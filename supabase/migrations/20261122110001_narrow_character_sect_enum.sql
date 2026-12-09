-- Mudança de produto: a crônica só oferece Camarilla, Sabá e
-- Independente como seita selecionável — Anarquistas e Ashirra saem do
-- catálogo. Postgres não suporta ALTER TYPE ... DROP VALUE, então o
-- enum é recriado do zero (seguro porque a tabela characters está
-- vazia neste momento — toda a base de personagens foi limpa antes
-- desta migration).

create type character_sect_new as enum ('camarilla', 'sabbat', 'independent');

alter table characters
  alter column sect type character_sect_new
  using (case when sect::text in ('camarilla', 'sabbat', 'independent') then sect::text::character_sect_new else null end);

-- save_character_lineage referencia o tipo antigo no parâmetro p_sect;
-- precisa ser recriada depois do rename para apontar pro tipo novo.
drop function if exists save_character_lineage(uuid, integer, character_lineage, text, text, date, character_sect);

drop type character_sect;
alter type character_sect_new rename to character_sect;

create or replace function save_character_lineage(
  p_character_id uuid,
  p_expected_version integer,
  p_lineage character_lineage,
  p_clan_id text default null,
  p_sire_name text default null,
  p_embrace_date date default null,
  p_sect character_sect default null
)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
  v_clan_changed boolean;
begin
  v_character := check_character_version(p_character_id, p_expected_version);

  if p_lineage <> 'clan' and p_clan_id is not null then
    raise exception 'Caitiff e Sangue-Ralo não têm clan_id.' using errcode = 'P0001';
  end if;
  if p_lineage = 'clan' and p_clan_id is null then
    raise exception 'Escolha um clã.' using errcode = 'P0001';
  end if;

  v_clan_changed := (v_character.lineage, v_character.clan_id) is distinct from (p_lineage, p_clan_id);

  update characters
    set lineage = p_lineage,
        clan_id = p_clan_id,
        sect = p_sect,
        version = version + 1,
        creation_step = greatest(creation_step, 2)
  where id = p_character_id
  returning * into v_character;

  update character_details
    set sire_name = p_sire_name, embrace_date = p_embrace_date
  where character_id = p_character_id;

  if v_clan_changed then
    delete from character_disciplines where character_id = p_character_id;
  end if;

  return v_character;
end;
$$;

grant execute on function save_character_lineage(uuid, integer, character_lineage, text, text, date, character_sect) to authenticated;

-- Corrige o registro já existente da crônica (settings.sects_enabled
-- ainda listava as seitas removidas).
update chronicles
set settings = jsonb_set(settings, '{sects_enabled}', '["camarilla", "sabbat", "independent"]'::jsonb)
where slug = 'vermillion';
