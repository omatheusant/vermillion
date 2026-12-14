-- Decisão de 2026-12-14: a ficha é publicada automaticamente assim que o
-- Conselho aprova — não existe mais um passo "Publicar" manual do jogador.
-- approve_character passa a levar o personagem direto de submitted para
-- published/public na mesma transação (ADR 0007), registrando os dois
-- eventos de revisão ('approved' e 'published').
--
-- publish_character continua existindo só para personagens legados que
-- ainda estejam em 'approved' (o backfill abaixo publica as reais).

create or replace function approve_character(p_character_id uuid, p_comment text default null)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
  v_snapshot jsonb;
begin
  select * into v_character from characters where id = p_character_id for update;
  if v_character is null then
    raise exception 'Personagem não encontrado.' using errcode = 'P0002';
  end if;
  if not is_chronicle_staff(v_character.chronicle_id) then
    raise exception 'Apenas narradores podem aprovar.' using errcode = '42501';
  end if;
  if v_character.status <> 'submitted' then
    raise exception 'Personagem não está em avaliação.' using errcode = 'P0001';
  end if;

  v_snapshot := build_character_snapshot(p_character_id);

  perform set_config('vermillion.via_rpc', 'on', true);
  update characters
    set status = 'published',
        visibility = 'public',
        slug = coalesce(
          slug,
          lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(id::text, 1, 8)
        ),
        public_share_token = coalesce(public_share_token, encode(extensions.gen_random_bytes(16), 'hex'))
  where id = p_character_id
  returning * into v_character;

  insert into review_events (character_id, reviewer_id, action, comment)
  values (p_character_id, auth.uid(), 'approved', p_comment);

  insert into review_events (character_id, reviewer_id, action)
  values (p_character_id, auth.uid(), 'published');

  insert into character_revisions (character_id, snapshot, reason, created_by)
  values (p_character_id, v_snapshot, 'creation_approved', auth.uid());

  return v_character;
end;
$$;

grant execute on function approve_character(uuid, text) to authenticated;

-- Backfill: publica as fichas que já estavam aprovadas e esperando o
-- clique manual. O evento 'published' é atribuído a quem aprovou.
do $$
declare
  r record;
begin
  perform set_config('vermillion.via_rpc', 'on', true);

  for r in
    select c.id,
           (select re.reviewer_id
              from review_events re
             where re.character_id = c.id and re.action = 'approved'
             order by re.created_at desc
             limit 1) as reviewer_id
      from characters c
     where c.status = 'approved'
       -- Personagens das contas de teste (scripts/test-accounts.mjs) não
       -- vão para a galeria pública real.
       and c.name not like '[TESTE]%'
  loop
    update characters
      set status = 'published',
          visibility = 'public',
          slug = coalesce(
            slug,
            lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(id::text, 1, 8)
          ),
          public_share_token = coalesce(public_share_token, encode(extensions.gen_random_bytes(16), 'hex'))
    where id = r.id;

    if r.reviewer_id is not null then
      insert into review_events (character_id, reviewer_id, action)
      values (r.id, r.reviewer_id, 'published');
    end if;
  end loop;

  perform set_config('vermillion.via_rpc', 'off', true);
end;
$$;
