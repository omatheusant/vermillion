-- A declaração altera apenas a linhagem exibida. Manter as colunas antigas
-- nulas preserva as dependências da view sem consultar os valores privados.
create or replace view public.public_characters with (security_barrier = true) as
select c.id, c.owner_id, c.slug, c.public_share_token, c.name,
  case when c.lineage in ('caitiff','thin_blood') then d.public_clan_id else c.clan_id end as clan_id,
  case when c.lineage in ('caitiff','thin_blood') and d.public_clan_id is not null
    then 'clan'::public.character_lineage else c.lineage end as lineage,
  c.visibility, c.status, c.created_at,
  d.social_name, d.apparent_age, d.nationality, d.occupation, d.concept,
  null::text as ambition, null::text as desire,
  d.appearance, d.personality, nullif(btrim(d.public_story),'') as public_story,
  null::public.character_sect as sect, d.distinguishing_features
from public.characters c
join public.character_details d on d.character_id = c.id
where c.visibility = 'public' and c.status = 'published';
