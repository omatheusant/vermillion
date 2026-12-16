-- Roll back access and triggers while retaining notes, history, pending deliveries and authors.
begin;
drop trigger if exists portal_character on public.characters;
drop trigger if exists portal_npc on public.npcs;
revoke execute on function public.vm_portal(text,jsonb) from service_role;
revoke execute on function public.portal_delivery(text[]) from service_role;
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
