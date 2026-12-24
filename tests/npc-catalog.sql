-- Inside a rollback-only transaction after the migration.
select count(*),count(npc_id),count(*) filter(where is_available) from narration_npcs;
do $test$
declare item jsonb; old_id uuid;
begin
  assert exists(select from narration_npcs where name='Viktor Volkov' and is_available);
  select value into strict item from jsonb_array_elements(public.vm_catalog('catalog','{"kind":"npcs"}'))
    where value->>'name'='Ana Harrow';
  select id into strict old_id from narration_npcs where npc_id=(item->>'id')::uuid and is_available;
  assert not has_table_privilege('authenticated','narration_npcs','UPDATE');
  perform public.vm_catalog('saveCatalog',jsonb_build_object('kind','npcs','revision',item->>'revision',
    'item',item||'{"name":"Teste de revisão","discord":false,"discord_description":"Teste"}'::jsonb));
  assert exists(select from narration_npcs where id=old_id and name='Teste de revisão' and not is_available and description='Teste');
  begin
    perform public.vm_catalog('saveCatalog',jsonb_build_object('kind','npcs','revision',item->>'revision','item',item));
    raise exception 'Revisão antiga aceita';
  exception when sqlstate 'PT409' then null; end;
  select value into strict item from jsonb_array_elements(public.vm_catalog('catalog','{"kind":"npcs"}'))
    where value->>'name'='Teste de revisão';
  insert into vm_private.codex_images(category,record_id,slot,label,image,actor,username,restored)
    values('npcs',item->>'id','portrait','Teste','teste.webp',gen_random_uuid(),'Teste',false);
  perform public.vm_catalog('catalogImage',jsonb_build_object('kind','npcs','id',item->>'id',
    'slot','portrait','path','exemplo.webp','revision',item->>'revision'));
  assert exists(select from vm_private.codex_images where record_id=item->>'id' and previous='teste.webp' and image is null);
end $test$;
