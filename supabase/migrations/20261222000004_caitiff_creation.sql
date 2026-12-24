-- Suspeito é derivado da linhagem, sem consumir pontos de defeito.
-- O Status posterior (XP ou reputação na corte) não faz parte da criação.
create function vm_private.caitiff_reserved(ref uuid, label text) returns boolean
language sql stable set search_path=pg_catalog as $$
  select coalesce((select name from public.reference_advantages where id=ref), label, '')
    ~* '^[[:space:]]*(status|suspeito)([^[:alnum:]]|$)'
$$;

create function vm_private.guard_caitiff_creation() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if tg_table_name='characters' then
    if not exists (
      select from public.character_advantages a where a.character_id=new.id
        and a.source <> 'xp' and vm_private.caitiff_reserved(a.ref_id,a.custom_label)
      union all
      select from public.character_flaws f where f.character_id=new.id
        and f.source <> 'xp' and vm_private.caitiff_reserved(f.ref_id,f.custom_label)
    ) then return new; end if;
  elsif not vm_private.caitiff_reserved(new.ref_id,new.custom_label)
     or not exists (select from public.characters where id=new.character_id and lineage='caitiff') then
    return new;
  end if;
  raise exception 'Caitiff começa sem Status e já recebe Suspeito. Remova a escolha na etapa 6 e redistribua os pontos.';
end $$;

revoke all on function vm_private.caitiff_reserved,vm_private.guard_caitiff_creation
  from public,anon,authenticated,service_role;
create trigger caitiff_merit before insert or update on public.character_advantages
  for each row when (new.source <> 'xp') execute function vm_private.guard_caitiff_creation();
create trigger caitiff_flaw before insert or update on public.character_flaws
  for each row when (new.source <> 'xp') execute function vm_private.guard_caitiff_creation();
create trigger caitiff_lineage before update of lineage,status on public.characters
  for each row when (new.lineage='caitiff' and (old.lineage is distinct from new.lineage
    or (old.status='draft' and new.status='submitted')
    or (old.status='submitted' and new.status in ('approved','published'))))
  execute function vm_private.guard_caitiff_creation();
