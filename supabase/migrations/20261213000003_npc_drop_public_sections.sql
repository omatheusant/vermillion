-- NPCs simplificados, parte final: sai o texto público longo (seções),
-- substituído por npcs.summary, e a save_npc antiga que gravava as seções
-- e a parte privada. Aplicar junto com o deploy do código que já não lê
-- public_sections (o anterior quebraria no Códice).

alter table npcs drop column public_sections;

drop function if exists save_npc(uuid, uuid, jsonb, jsonb);
