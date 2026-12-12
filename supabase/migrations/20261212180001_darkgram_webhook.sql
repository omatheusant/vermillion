-- Darkgram no Discord com o nome e a foto do personagem (decisão de
-- 2026-12-12): o bot cria UM webhook no canal do Darkgram e cada post sai
-- por ele com `username`/`avatar_url` do perfil — sem bots separados.

-- O token do webhook é uma credencial (quem tem, posta no canal). Tabela
-- com RLS ligada e NENHUMA policy: só o servidor (service role) lê/escreve.
create table darkgram_discord_webhook (
  id boolean primary key default true check (id),
  channel_id text not null,
  webhook_id text not null,
  webhook_token text not null,
  updated_at timestamptz not null default now()
);

create trigger trg_darkgram_discord_webhook_updated_at before update on darkgram_discord_webhook
  for each row execute function set_updated_at();

alter table darkgram_discord_webhook enable row level security;

-- Por qual webhook o post saiu (para apagar a mensagem pelo mesmo caminho).
alter table social_posts add column discord_webhook_id text;

-- Avatares públicos do Darkgram: o Discord precisa buscar a foto por URL.
-- Só o avatar do perfil vai para cá (cópia feita pelo servidor); as
-- imagens dos posts continuam no bucket privado `social`.
insert into storage.buckets (id, name, public)
values ('darkgram-public', 'darkgram-public', true)
on conflict (id) do nothing;
