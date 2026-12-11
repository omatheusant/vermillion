-- Painel do bot de narração, segunda leva:
-- 1. Mais de um cargo marcado nos pedidos (ex.: @Narradores e @Mestres).
--    Todos os cargos escolhidos são marcados, veem o canal e podem
--    assumir/fechar. O cargo único já escolhido é preservado.
-- 2. Texto do embed do painel (#solicitar-narração) editável pelo
--    Conselho. null = usa o texto padrão definido em código
--    (src/lib/discord/narration-ui.ts). Limites = limites do Discord.

alter table discord_bot_settings
  add column narrator_role_ids text[] not null default '{}',
  add column panel_embed_title text check (panel_embed_title is null or length(panel_embed_title) <= 256),
  add column panel_embed_description text
    check (panel_embed_description is null or length(panel_embed_description) <= 4000),
  add column panel_embed_color text
    check (panel_embed_color is null or panel_embed_color ~ '^#[0-9a-fA-F]{6}$'),
  add column panel_embed_footer text check (panel_embed_footer is null or length(panel_embed_footer) <= 2048),
  add column panel_button_label text
    check (panel_button_label is null or length(panel_button_label) between 1 and 80);

update discord_bot_settings
set narrator_role_ids = array[narrator_role_id]
where narrator_role_id is not null;

alter table discord_bot_settings drop column narrator_role_id;
