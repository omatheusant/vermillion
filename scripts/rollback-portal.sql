-- Roll back access and triggers while retaining notes, history, pending deliveries and authors.
begin;
-- Restore legacy editing only if the affinity migration was applied.
do $ begin
  if to_regprocedure('vm_private.vm_bonds(text,jsonb)') is not null then
    drop function public.vm_bonds(text,jsonb);
    alter function vm_private.vm_bonds(text,jsonb) set schema public;
    grant execute on function public.vm_bonds(text,jsonb) to authenticated;
  end if;
end $;
drop trigger if exists portal_character on public.characters;
drop trigger if exists portal_npc on public.npcs;
revoke execute on function public.vm_portal(text,jsonb) from service_role;
revoke execute on function public.portal_delivery(text[]) from service_role;
revoke execute on function public.vm_catalog(text,jsonb) from service_role;
grant insert,update,delete on public.npcs,public.locations to authenticated;
create policy npcs_write_staff on public.npcs for all using(is_chronicle_staff(chronicle_id));
create policy locations_write_staff on public.locations for all using(is_chronicle_staff(chronicle_id));
create policy npcs_storage_write_staff on storage.objects for all using(bucket_id='npcs' and exists(select 1 from chronicle_memberships where user_id=auth.uid() and role in ('storyteller','admin')));
create policy locations_storage_write_staff on storage.objects for all using(bucket_id='locations' and exists(select 1 from chronicle_memberships where user_id=auth.uid() and role in ('storyteller','admin')));
drop function public.vm_court_status(text,jsonb);
alter function vm_private.vm_court_status(text,jsonb) set schema public;
grant execute on function public.vm_court_status(text,jsonb) to authenticated;
-- The original chronicle staff RLS policies remain in effect.
grant select,delete on public.character_notes,public.player_notes to authenticated;
grant select on public.character_note_entries,public.player_note_entries to authenticated;
grant insert (chronicle_id,character_id,author_id,category,title,body) on public.character_notes to authenticated;
grant insert (chronicle_id,subject_user_id,author_id,category,title,body) on public.player_notes to authenticated;
grant insert (chronicle_id,note_id,author_id,body) on public.character_note_entries,public.player_note_entries to authenticated;
commit;
