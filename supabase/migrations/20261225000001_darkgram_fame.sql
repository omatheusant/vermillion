-- Os contadores exibidos já somam extras e interações reais. Nunca criar
-- vínculos, notificações ou curtidas em nome de outros jogadores.
create function vm_private.dg_audience(pc uuid) returns integer
language sql stable set search_path = public, pg_temp as $$
  -- Mesma composição de displayedTraits: o pacote novo substitui o legado.
  with sheet as (
    select c.lineage, d.creation_choices as choices
    from characters c left join character_details d on d.character_id = c.id
    where c.id = pc
  ), fame as (
    select coalesce((
      select sum(a.dots) from character_advantages a
      left join reference_advantages r on r.id = a.ref_id
      where a.character_id = pc and lower(trim(coalesce(r.name, a.custom_label))) = 'fama'
        and (a.source <> 'predator_type' or choices is null)
    ), 0) + case
      when lineage = 'thin_blood' then 0
      when choices #>> '{hunt,type}' = 'scene_queen' then 1
      when choices #>> '{hunt,type}' = 'osiris'
        and choices #>> '{hunt,answers,fame}' ~ '^[0-3]$'
        then (choices #>> '{hunt,answers,fame}')::integer
      else 0 end as dots
    from sheet
  )
  select (array[150,2000,10000,100000,500000,1000000])[1 + least(5, dots)::integer] from fame
$$;

alter table social_profiles drop constraint chk_social_profile_extras_staff,
  add constraint chk_social_player_counts check (character_id is null or extra_following = 0);

-- O valor de jogador é sempre calculado pelo banco, inclusive em INSERT direto.
create function vm_private.dg_player_counts() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.extra_followers := vm_private.dg_audience(new.character_id);
  return new;
end $$;

drop trigger trg_social_profiles_guard_extras on social_profiles;
create trigger trg_social_profiles_guard_extras before insert or update on social_profiles
  for each row when (new.character_id is null) execute function guard_social_profile_extras();
create trigger dg_player_counts before insert or update of extra_followers on social_profiles
  for each row when (new.character_id is not null) execute function vm_private.dg_player_counts();

create function vm_private.dg_refresh_audience() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare pc uuid; affected uuid[];
begin
  if tg_table_name = 'characters' then
    affected := array[new.id];
  else
    affected := array[old.character_id, new.character_id];
  end if;
  for pc in select distinct id from unnest(affected) ids(id) where id is not null order by id loop
    -- Serializa compras concorrentes antes de reler a ficha.
    perform 1 from social_profiles where character_id = pc for update;
    if found then
      update social_profiles set extra_followers = default
      where character_id = pc and extra_followers <> vm_private.dg_audience(pc);
    end if;
  end loop;
  return null;
end $$;

create trigger dg_advantage_fame after insert or update or delete on character_advantages
  for each row execute function vm_private.dg_refresh_audience();
create trigger dg_predator_fame after insert or update of creation_choices or delete on character_details
  for each row execute function vm_private.dg_refresh_audience();
create trigger dg_lineage_fame after update of lineage on characters
  for each row when (old.lineage is distinct from new.lineage) execute function vm_private.dg_refresh_audience();

update social_profiles set extra_followers = default where character_id is not null;

-- Um sorteio por publicação, sobre a audiência na data do envio.
create function vm_private.dg_post_likes(author uuid) returns integer
language sql volatile set search_path = public, pg_temp as $$
  select round((p.extra_followers + (select count(*) from social_follows where followed_id = p.id))
               * (0.60 + random() * 0.15))::integer
  from social_profiles p where p.id = author and p.character_id is not null
$$;

-- A guarda existente continua validando ajustes manuais de NPCs.
alter table social_posts disable trigger trg_social_posts_guard_extras;
update social_posts s set extra_likes = vm_private.dg_post_likes(s.profile_id)
from social_profiles p where p.id = s.profile_id and p.character_id is not null and s.extra_likes = 0;
alter table social_posts enable trigger trg_social_posts_guard_extras;

create function vm_private.dg_initial_likes() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.extra_likes := coalesce(vm_private.dg_post_likes(new.profile_id), new.extra_likes);
  return new;
end $$;

-- PostgreSQL executa os gatilhos em ordem alfabética, após validar o valor enviado.
create trigger trg_social_posts_initial_likes before insert on social_posts
  for each row execute function vm_private.dg_initial_likes();
