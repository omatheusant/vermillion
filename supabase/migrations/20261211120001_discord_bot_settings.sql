-- Configuração do bot de narração feita pelo painel do Conselho, em vez
-- de variáveis de ambiente: o servidor vem do fluxo OAuth "Conectar com
-- Discord" (que também adiciona o bot), e categoria/canal/cargo são
-- escolhidos em menus. Credenciais (token, chaves) continuam só em env.
--
-- Linha única (crônica single-tenant, um servidor de Discord).

create table discord_bot_settings (
  id boolean primary key default true check (id),
  guild_id text,
  guild_name text,
  narration_category_id text,
  panel_channel_id text,
  narrator_role_id text,
  -- Mensagem do painel já publicada: republicar edita em vez de duplicar.
  panel_message_id text,
  connected_by uuid references profiles(id) on delete set null,
  connected_by_discord_id text,
  connected_by_discord_username text,
  connected_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into discord_bot_settings (id) values (true);

create trigger trg_discord_bot_settings_updated_at before update on discord_bot_settings
  for each row execute function set_updated_at();

alter table discord_bot_settings enable row level security;

-- Staff lê e altera pelo painel; o bot lê pela service-role.
create policy discord_bot_settings_select_staff on discord_bot_settings for select
  using (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );

create policy discord_bot_settings_update_staff on discord_bot_settings for update
  using (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  )
  with check (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );
