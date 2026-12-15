alter table social_profiles add column subtitle text
  check (subtitle is null or (length(subtitle) between 1 and 60 and length(trim(subtitle)) > 0));
alter table social_posts add column is_pinned boolean not null default false;

grant update(subtitle) on social_profiles to authenticated;
grant update(is_pinned) on social_posts to authenticated;

-- A moderação pode editar outros campos, mas o subtítulo pertence ao perfil.
create function dg_guard_subtitle() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.subtitle is distinct from old.subtitle and not can_act_as_profile(old.id) then
    raise exception 'Perfil indisponível' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger dg_guard_subtitle before update of subtitle on social_profiles
  for each row execute function dg_guard_subtitle();

-- Um narrador pode operar várias contas. Só a ativa pode mudar seus destaques.
create function dg_guard_pin() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if ((tg_op = 'INSERT' and new.is_pinned) or
      (tg_op = 'UPDATE' and new.is_pinned is distinct from old.is_pinned))
      and new.profile_id is distinct from dg_actor() then
    raise exception 'Selecione o perfil autor da publicação' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger dg_guard_pin before insert or update of is_pinned on social_posts
  for each row execute function dg_guard_pin();
