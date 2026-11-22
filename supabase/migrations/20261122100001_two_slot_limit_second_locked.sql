-- Mudança de produto (atualização ADR 0002, 2026-11-22): o teto deixa de
-- ser 3 personagens ativos e passa a ser 2 slots conceituais por
-- usuário+crônica, dos quais só o 1º está liberado por enquanto — o 2º
-- fica bloqueado (sem data definida para destravar, é decisão manual
-- futura, nunca configuração de crônica).
--
-- A constraint `characters_slot_number_check` (1..3) NÃO é alterada
-- aqui: dados de seed/demo já existentes têm personagens em slot 2 e 3
-- (ex. demo-jogador), e apertar o CHECK agora quebraria essas linhas
-- sem motivo — a restrição real de produto é feita só pela função de
-- atribuição abaixo, que a partir desta migration só sorteia o slot 1.
-- Destravar o 2º slot no futuro não exige nova migration de schema, só
-- ampliar esse array de volta para array[1,2].

create or replace function assign_character_slot()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_slot smallint;
begin
  if new.status = 'archived' then
    new.slot_number := null;
    return new;
  end if;

  if tg_op = 'UPDATE' and old.slot_number is not null and old.status <> 'archived' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || ':' || new.chronicle_id::text, 0));

  -- Só o slot 1 é sorteável por enquanto (ver nota no topo do arquivo);
  -- o slot 2 existe no schema mas nunca é atribuído até essa lista
  -- voltar a incluir 2.
  select s.slot into v_slot
  from unnest(array[1]) as s(slot)
  where not exists (
    select 1 from characters c
    where c.owner_id = new.owner_id
      and c.chronicle_id = new.chronicle_id
      and c.status <> 'archived'
      and c.slot_number = s.slot
      and c.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
  )
  order by s.slot
  limit 1;

  if v_slot is null then
    raise exception 'Limite de personagens ativos atingido para esta crônica. O segundo slot ainda está bloqueado.' using errcode = 'P0001';
  end if;

  new.slot_number := v_slot;
  return new;
end;
$$;

create or replace function enforce_chronicle_settings_shape()
returns trigger
language plpgsql
as $$
begin
  if new.settings ? 'max_active_characters' then
    raise exception 'O teto de personagens ativos é fixo em 2 slots (1 liberado, 1 bloqueado — ADR 0002) — não é uma configuração de crônica.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
