-- Metadados mínimos dos perfis do Darkgram para qualquer membro: se o
-- personagem virou memorial (arquivado) e o clã. A RLS de `characters`
-- não deixa um jogador ler o personagem de outro — aqui só saem esses
-- dois campos, nunca a ficha.

create or replace function darkgram_profile_meta(p_profile_ids uuid[])
returns table (profile_id uuid, memorial boolean, clan_id text)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select sp.id, coalesce(c.status = 'archived', false), c.clan_id
  from social_profiles sp
  left join characters c on c.id = sp.character_id
  where sp.id = any(p_profile_ids)
    and is_chronicle_member(sp.chronicle_id);
$$;

grant execute on function darkgram_profile_meta(uuid[]) to authenticated;
