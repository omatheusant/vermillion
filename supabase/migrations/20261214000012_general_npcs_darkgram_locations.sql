-- Consolida também rascunhos e grupos antigos importados.
alter table npcs alter column npc_group set default 'gerais';
update npcs set npc_group = 'gerais'
where npc_group not in ('corte', 'dominios', 'representantes', 'mortais', 'gerais');

-- Um estabelecimento tem identidade própria. Não apagar seu histórico ao excluir o local.
alter table social_profiles
  add column is_other boolean not null default false,
  add column location_id uuid unique references locations(id) on delete no action,
  drop constraint chk_social_profile_owner,
  add constraint chk_social_profile_owner check (num_nonnulls(character_id, npc_id, location_id) + is_other::integer = 1),
  drop constraint chk_social_profile_extras_npc,
  add constraint chk_social_profile_extras_staff check (
    character_id is null or (extra_followers = 0 and extra_following = 0)
  );

alter policy social_profiles_insert on social_profiles with check (
  (is_other and is_chronicle_staff(chronicle_id))
  or (location_id is null and can_create_social_profile(chronicle_id, character_id, npc_id))
  or (location_id is not null and is_chronicle_staff(chronicle_id) and exists (
    select 1 from locations l where l.id = social_profiles.location_id
      and l.chronicle_id = social_profiles.chronicle_id and l.category = 'estabelecimentos'
  ))
);

create or replace function can_act_as_profile(p_profile_id uuid)
returns boolean
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select exists (
    select 1
    from social_profiles sp
    left join characters c on c.id = sp.character_id
    where sp.id = p_profile_id
      and (
        (sp.character_id is not null and c.owner_id = auth.uid() and c.status in ('approved', 'published'))
        or (sp.character_id is null and is_chronicle_staff(sp.chronicle_id))
      )
  );
$$;

create or replace function dg_profile_guard() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if tg_op='UPDATE' and (new.character_id,new.npc_id,new.location_id,new.is_other,new.chronicle_id,new.id) is distinct from
 (old.character_id,old.npc_id,old.location_id,old.is_other,old.chronicle_id,old.id) then raise exception 'Identidade imutável'; end if;
 if new.avatar_path is not null and (tg_op='INSERT' or new.avatar_path is distinct from old.avatar_path)
 and (split_part(new.avatar_path,'/',1)<>new.id::text or new.avatar_path !~ '^[a-f0-9-]+/avatar-[a-zA-Z0-9_-]+\.(png|webp|jpg|jpeg)$')
 then raise exception 'Avatar inválido'; end if;
 return new;
end $$;

create or replace function guard_social_post_extras()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if (tg_op = 'INSERT' and new.extra_likes <> 0)
     or (tg_op = 'UPDATE' and new.extra_likes is distinct from old.extra_likes) then
    if not is_chronicle_staff(new.chronicle_id) then
      raise exception 'Só narradores ajustam as curtidas de um post.' using errcode = '42501';
    end if;
    if new.extra_likes <> 0 and not exists (
      select 1 from social_profiles p where p.id = new.profile_id and p.character_id is null
    ) then
      raise exception 'Curtidas extras só valem para posts de NPC ou estabelecimento.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
