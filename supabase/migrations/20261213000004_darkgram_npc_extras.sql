-- Darkgram: números "de cenário" para perfis de NPC (pedido de 2026-12-12).
-- NPCs são perfis mais estáticos que dão vida à rede; a staff pode somar
-- seguidores/seguindo ao perfil e curtidas aos posts dele. O exibido é
-- sempre real + extra, então seguir/curtir de verdade continua contando.
--
-- Jogadores podem editar o próprio perfil e os próprios posts pela RLS,
-- por isso a regra mora no banco: extras só em NPC (check) e só a staff
-- altera (trigger).

alter table social_profiles
  add column extra_followers integer not null default 0 check (extra_followers between 0 and 9999999),
  add column extra_following integer not null default 0 check (extra_following between 0 and 9999999),
  add constraint chk_social_profile_extras_npc
    check (npc_id is not null or (extra_followers = 0 and extra_following = 0));

alter table social_posts
  add column extra_likes integer not null default 0 check (extra_likes between 0 and 9999999);

create or replace function guard_social_profile_extras()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if (tg_op = 'INSERT' and (new.extra_followers <> 0 or new.extra_following <> 0))
     or (tg_op = 'UPDATE' and (new.extra_followers is distinct from old.extra_followers
                               or new.extra_following is distinct from old.extra_following)) then
    if not is_chronicle_staff(new.chronicle_id) then
      raise exception 'Só narradores ajustam os números de um perfil.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_social_profiles_guard_extras before insert or update on social_profiles
  for each row execute function guard_social_profile_extras();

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
      select 1 from social_profiles p where p.id = new.profile_id and p.npc_id is not null
    ) then
      raise exception 'Curtidas extras só valem para posts de NPC.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_social_posts_guard_extras before insert or update on social_posts
  for each row execute function guard_social_post_extras();
