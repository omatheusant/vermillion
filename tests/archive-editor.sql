
-- Run in a transaction and roll back.
do $$
declare r jsonb; p jsonb; m jsonb; k text;
begin
  assert not has_table_privilege('authenticated','public.chronicles','update');
  assert not has_function_privilege('authenticated','public.vm_catalog(text,jsonb)','execute');
  assert not exists(select from pg_policies where schemaname='storage' and policyname='codex_upload');
  begin
    perform public.vm_codex_images('history','{"category":"clas"}');
    raise exception 'private history exposed';
  exception when insufficient_privilege then null; end;
  r:=public.vm_catalog('catalog','{"kind":"settings"}')->0;
  p:=jsonb_build_object('kind','settings','revision',r->>'revision','item',r-'revision');
  perform public.vm_catalog('saveCatalog',p);
  begin
    perform public.vm_catalog('saveCatalog',p);
    raise exception 'stale settings';
  exception when sqlstate 'PT409' then null; end;
  foreach k in array array['clans','locations','npcs'] loop
    r:=public.vm_catalog('catalog',jsonb_build_object('kind',k))->0;
    if r is null then continue; end if;
    p:=jsonb_build_object('kind',k,'id',r->>'id','revision',r->>'revision','slot','portrait');
    m:=public.vm_catalog('media',p);
    perform public.vm_catalog('catalogImage',p||'{"path":"test.webp"}');
    begin
      perform public.vm_catalog('catalogImage',p);
      raise exception 'stale image';
    exception when sqlstate 'PT409' then null; end;
    p:=p||jsonb_build_object('revision',pg_current_xact_id()::text);
    assert public.vm_catalog('media',p)#>>'{assets,portrait}'='test.webp';
    perform public.vm_catalog('catalogImage',p||jsonb_build_object('version',public.vm_catalog('media',p)#>>'{versions,1,version}'));
    assert public.vm_catalog('media',p)->'assets'=m->'assets';
  end loop;
end$$;
select 'ok';

set local request.jwt.claim.role='service_role';
do $$
declare t jsonb;
begin
  t:=public.vm_codex_images('history','{"category":"clas"}')->0;
  if t is not null then
    perform public.vm_codex_images('restore',jsonb_build_object('category','clas','id',t->>'record_id',
      'slot','portrait','version',t->>'revision','revision',t->>'revision','editor','Test','label','Test'));
  end if;
end$$;
