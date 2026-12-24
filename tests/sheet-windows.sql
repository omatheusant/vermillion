-- Run inside a transaction with ROLLBACK. Requires a published character,
-- a second character and both admin and storyteller memberships.
begin;
do $test$
declare
  pc public.characters;
  admin_id uuid;
  narrator uuid;
  second uuid;
  log jsonb;
  stale int;
begin
  select * into strict pc from characters where status='published' and edit_window is null limit 1;
  select user_id into strict admin_id from chronicle_memberships where role='admin' and chronicle_id=pc.chronicle_id limit 1;
  select user_id into strict narrator from chronicle_memberships where role='storyteller' and chronicle_id=pc.chronicle_id limit 1;
  select id into strict second from characters where id<>pc.id and status='published' and edit_window is null limit 1;
  assert not has_table_privilege('authenticated','characters','UPDATE');
  assert not has_table_privilege('authenticated','character_details','UPDATE');
  assert not has_table_privilege('authenticated','vm_private.sheet_history','SELECT');
  assert not has_function_privilege('authenticated','commit_character_creation(uuid,uuid,int,int,jsonb)','execute');
  perform set_config('request.jwt.claim.sub',pc.owner_id::text,true);
  begin
    perform update_character_profile(pc.id,pc.version,'Teste','Teste');
    raise exception 'profile allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform save_sheet_story(pc.id,pc.version);
    raise exception 'story allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform commit_character_creation(pc.id,pc.owner_id,pc.version,4,'{}');
    raise exception 'service bypass';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',narrator::text,true);
  begin
    perform set_sheet_editing(pc.id,pc.version,true,'teste');
    raise exception 'staff unlocked';
  exception when insufficient_privilege then null; end;
  begin
    perform sheet_history_page(pc.id);
    raise exception 'staff read';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',admin_id::text,true);
  perform set_sheet_editing(pc.id,pc.version,true,'teste');
  set constraints all immediate;
  set constraints all deferred;
  assert (select edit_window is null from characters where id=second);
  perform set_config('request.jwt.claim.sub',pc.owner_id::text,true);
  pc:=save_sheet_story(pc.id,pc.version+1,12::smallint,'Teste','Cicatriz');
  set constraints all immediate;
  set constraints all deferred;
  stale:=pc.version;
  perform set_config('request.jwt.claim.sub','',true);
  perform commit_character_creation(pc.id,pc.owner_id,pc.version,4,
    '{"preset":"balanced","skills":[{"skillId":"athletics","value":2}],"specs":[]}');
  set constraints all immediate;
  set constraints all deferred;
  perform set_config('request.jwt.claim.sub',admin_id::text,true);
  log:=sheet_history_page(pc.id);
  assert log->0->>'actor'=pc.owner_id::text;
  assert log->1->'changes'->'distinguishing_features'->>1='Cicatriz';
  assert log->2->>'reason'='teste';
  assert log->0->>'window_id'=log->2->>'window_id';
  perform set_sheet_editing(pc.id,pc.version+1,false,'');
  set constraints all immediate;
  set constraints all deferred;
  perform set_config('request.jwt.claim.sub',pc.owner_id::text,true);
  begin
    perform save_sheet_story(pc.id,stale);
    raise exception 'old tab';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',admin_id::text,true);
  perform set_sheet_editing(pc.id,pc.version+2,true,'teste');
  perform set_config('request.jwt.claim.sub',pc.owner_id::text,true);
  begin
    perform save_sheet_story(pc.id,stale);
    raise exception 'old version';
  exception when sqlstate 'P0003' then null; end;
  perform commit_character_creation(pc.id,pc.owner_id,pc.version+3,9,'{}');
  assert (select edit_window is null and status='published' from characters where id=pc.id);
  set constraints all immediate;
end $test$;
rollback;
select 'sheet checks passed';
