-- Darkgram: stories também vão para o Discord (decisão de 2026-12-12), num
-- canal próprio, configurável separado do canal dos posts.

-- Canal dos stories (vazio = stories ficam só no site).
alter table discord_bot_settings add column darkgram_stories_channel_id text;

-- Um webhook POR CANAL (antes era um só, do canal dos posts). Se posts e
-- stories usarem o mesmo canal, compartilham o webhook. Continua sem
-- nenhuma policy: só o servidor (service role) lê o token.
alter table darkgram_discord_webhook drop constraint darkgram_discord_webhook_pkey;
alter table darkgram_discord_webhook drop column id;
alter table darkgram_discord_webhook add primary key (channel_id);
create unique index idx_darkgram_discord_webhook_id on darkgram_discord_webhook(webhook_id);

-- Espelho do story no Discord (mesma ideia do social_posts). A mensagem é
-- apagada quando o story é apagado ou quando a limpeza remove o vencido.
alter table social_stories
  add column discord_status text not null default 'pending'
    check (discord_status in ('pending', 'sent', 'failed', 'skipped')),
  add column discord_channel_id text,
  add column discord_message_id text,
  add column discord_webhook_id text;

-- Stories antigos (de antes desta migration) nunca foram enviados.
update social_stories set discord_status = 'skipped';
