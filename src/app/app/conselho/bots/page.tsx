import Link from "next/link";
import { CheckCircle2, CircleDashed, Drama, Plug, RefreshCw, Server, Smartphone } from "lucide-react";
import { NarrationBotSettingsForm } from "@/components/vermillion/narration-bot-settings-form";
import { NarrationEmbedEditor } from "@/components/vermillion/narration-embed-editor";
import { DarkgramChannelForm } from "@/components/darkgram/darkgram-channel-form";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { requireCouncilStaff } from "@/lib/council";
import type { DiscordBotSettings } from "@/lib/discord/config";
import { formatDateTime, panelEmbedFromSettings } from "@/lib/discord/narration-ui";
import { OAUTH_CALLBACK_PATH, OAUTH_CONNECT_PATH } from "@/lib/discord/oauth";
import { loadBotSettings } from "@/lib/discord/settings";
import { loadBotState, BOTS_PATH, type BotState } from "@/lib/discord/bot-state";
import { getDarkgramWebhookStatus } from "@/lib/discord/darkgram";
import { getSiteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";

export const metadata = { title: "Bots" };

/**
 * Um só bot no servidor, com uma configuração por função: a conexão é
 * compartilhada; Narração (pedidos, painel) e Darkgram (posts com o nome e
 * a foto do personagem, via webhook) têm cada um a sua aba.
 */
const TABS = [
  { slug: "conexao", label: "Conexão", icon: Plug },
  { slug: "narracao", label: "Narração", icon: Drama },
  { slug: "darkgram", label: "Darkgram", icon: Smartphone },
] as const;
type TabSlug = (typeof TABS)[number]["slug"];

export default async function ConselhoBotsPage({ searchParams }: { searchParams: Promise<{ aba?: string; discord?: string }> }) {
  const { supabase } = await requireCouncilStaff();
  const { aba, discord } = await searchParams;
  const tab: TabSlug = TABS.some((t) => t.slug === aba) ? (aba as TabSlug) : "conexao";
  const settings = await loadBotSettings(supabase);
  const bot = await loadBotState(settings);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">Bots</h1>
          <p className="mt-1 text-sm text-ink-muted">O bot do Discord e o que cada função dele faz no servidor.</p>
        </div>
        {settings?.guild_name ? (
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <Server className="size-3.5" aria-hidden="true" />
            {settings.guild_name}
          </p>
        ) : null}
      </div>

      <nav aria-label="Funções do bot" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.slug}
            href={`${BOTS_PATH}?aba=${t.slug}`}
            aria-current={tab === t.slug ? "page" : undefined}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2 font-badge text-[0.7rem] uppercase tracking-[0.1em] transition-colors",
              tab === t.slug ? "border-ornament-gold text-foreground" : "border-transparent text-ink-muted hover:text-foreground",
            )}
          >
            <t.icon className="size-3.5" aria-hidden="true" />
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "conexao" ? <ConnectionSection settings={settings} bot={bot} discordStatus={discord} /> : null}
        {tab === "narracao" ? <NarrationSection settings={settings} bot={bot} /> : null}
        {tab === "darkgram" ? <DarkgramSection settings={settings} bot={bot} /> : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Conexão (compartilhada por todas as funções)
// ---------------------------------------------------------------

const OAUTH_FEEDBACK: Record<string, { tone: "ok" | "error"; text: string }> = {
  conectado: { tone: "ok", text: "Servidor conectado. Agora configure cada função nas abas Narração e Darkgram." },
  cancelado: { tone: "error", text: "A conexão foi cancelada na tela do Discord." },
  "erro-sessao": { tone: "error", text: "A tentativa de conexão expirou. Clique em Conectar de novo." },
  "sem-servidor": { tone: "error", text: "Nenhum servidor foi escolhido na tela do Discord." },
  "sem-permissao": {
    tone: "error",
    text: "Sua conta do Discord precisa da permissão Gerenciar Servidor (ou ser dona) no servidor escolhido.",
  },
  "sem-credenciais": { tone: "error", text: "Faltam as credenciais do bot nas variáveis de ambiente." },
  erro: { tone: "error", text: "Não foi possível concluir a conexão com o Discord. Tente de novo." },
};

async function ConnectionSection({
  settings,
  bot,
  discordStatus,
}: {
  settings: DiscordBotSettings | null;
  bot: BotState;
  discordStatus?: string;
}) {
  const feedback = discordStatus ? OAUTH_FEEDBACK[discordStatus] : undefined;
  const redirectUri = `${await getSiteUrl()}${OAUTH_CALLBACK_PATH}`;

  return (
    <div className="space-y-6">
      {feedback ? (
        <p
          role="status"
          className={cn(
            "rounded-sm border px-4 py-3 text-sm",
            feedback.tone === "ok" ? "border-ornament-gold/40 text-foreground" : "border-accent-crimson-bright/40 text-accent-crimson-bright",
          )}
        >
          {feedback.text}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <VelvetCard className="h-fit">
          <div className="space-y-5">
            <h2 className="font-display text-xl text-foreground">Conexão</h2>
            <StatusLine
              done={bot.missingCredentialKeys.length === 0}
              title="Credenciais"
              text={
                bot.missingCredentialKeys.length === 0
                  ? "Configuradas no servidor (nunca aparecem aqui)."
                  : `Faltam na Vercel: ${bot.missingCredentialKeys.join(", ")}.`
              }
            />
            <StatusLine
              done={Boolean(settings?.guild_id)}
              title="Servidor"
              text={
                settings?.guild_id
                  ? [
                      settings.guild_name ?? settings.guild_id,
                      settings.connected_by_discord_username ? `por @${settings.connected_by_discord_username}` : null,
                      settings.connected_at ? `em ${formatDateTime(settings.connected_at)}` : null,
                    ]
                      .filter(Boolean)
                      .join(" ")
                  : "Entre com sua conta do Discord e escolha o servidor. O bot é adicionado na mesma tela."
              }
            />
            {bot.credentials ? (
              <a
                href={OAUTH_CONNECT_PATH}
                className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-background px-3 text-[0.8rem] font-medium text-foreground transition-colors hover:border-ornament-gold/60"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                {settings?.guild_id ? "Reconectar com Discord" : "Conectar com Discord"}
              </a>
            ) : null}
            <details className="text-xs text-ink-muted">
              <summary className="cursor-pointer hover:text-foreground">Endereço de retorno do OAuth</summary>
              <p className="mt-2">Cadastre em Developer Portal → OAuth2 → Redirects:</p>
              <p className="mt-1 break-all font-mono text-foreground">{redirectUri}</p>
            </details>
          </div>
        </VelvetCard>

        <VelvetCard className="h-fit">
          <h2 className="font-display text-xl text-foreground">Um bot, várias funções</h2>
          <p className="mt-2 text-sm text-ink-muted">
            O mesmo bot cuida de tudo. No Discord ele aparece com o nome dele nos pedidos de narração, e o Darkgram posta com
            o nome e a foto de cada personagem, por um webhook que o bot cria sozinho.
          </p>
          <dl className="mt-5 space-y-3 text-sm">
            <FunctionRow
              icon={Drama}
              title="Narração"
              ok={bot.ready}
              text={bot.ready ? `Painel em ${bot.panelChannel?.label ?? "canal configurado"}.` : "Falta escolher categoria, canal ou cargos."}
              href={`${BOTS_PATH}?aba=narracao`}
            />
            <FunctionRow
              icon={Smartphone}
              title="Darkgram"
              ok={Boolean(settings?.darkgram_channel_id || settings?.darkgram_stories_channel_id)}
              text={darkgramSummary(settings, bot)}
              href={`${BOTS_PATH}?aba=darkgram`}
            />
          </dl>
          <p className="mt-5 text-xs text-ink-muted">
            Permissões que o bot pede ao entrar: gerenciar canais, cargos e webhooks; ver, enviar, anexar arquivos, incorporar
            links e ler o histórico. Se o bot entrou antes da função Darkgram, use Reconectar para conceder “Gerenciar
            Webhooks”.
          </p>
        </VelvetCard>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Narração
// ---------------------------------------------------------------

function NarrationSection({ settings, bot }: { settings: DiscordBotSettings | null; bot: BotState }) {
  return (
    <div className="space-y-6">
      <VelvetCard>
        <h2 className="font-display text-xl text-foreground">Canais e cargos</h2>
        <p className="mt-1 mb-5 text-sm text-ink-muted">
          Onde os pedidos de narração acontecem. Os pedidos e o catálogo de NPCs e cenários ficam em{" "}
          <Link href="/app/conselho/narracoes" className="link-gilded text-foreground">
            Narrações
          </Link>
          .
        </p>
        <Structure bot={bot}>
          {(structure) => (
            <NarrationBotSettingsForm
              categories={structure.categories}
              textChannels={structure.textChannels}
              roles={structure.roles}
              current={{
                categoryId: settings?.narration_category_id ?? null,
                panelChannelId: settings?.panel_channel_id ?? null,
                narratorRoleIds: settings?.narrator_role_ids ?? [],
              }}
            />
          )}
        </Structure>
      </VelvetCard>

      <div>
        <h2 className="mb-3 font-display text-xl text-foreground">Painel no Discord</h2>
        <NarrationEmbedEditor
          initial={panelEmbedFromSettings(settings)}
          canPublish={bot.ready}
          published={Boolean(settings?.panel_message_id)}
          channelLabel={bot.panelChannel?.label ?? null}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Darkgram
// ---------------------------------------------------------------

function darkgramSummary(settings: DiscordBotSettings | null, bot: BotState): string {
  const parts = [
    settings?.darkgram_channel_id ? `Posts em ${bot.darkgramChannel?.label ?? "canal configurado"}` : null,
    settings?.darkgram_stories_channel_id ? `stories em ${bot.darkgramStoriesChannel?.label ?? "canal configurado"}` : null,
  ].filter(Boolean);
  if (parts.length === 0) return "Sem canal: posts e stories ficam só no site.";
  const text = parts.join(", ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

async function DarkgramSection({ settings, bot }: { settings: DiscordBotSettings | null; bot: BotState }) {
  const postsChannelId = settings?.darkgram_channel_id ?? null;
  const storiesChannelId = settings?.darkgram_stories_channel_id ?? null;
  const webhooks = await getDarkgramWebhookStatus([postsChannelId ?? "", storiesChannelId ?? ""]);
  const sameChannel = Boolean(postsChannelId) && postsChannelId === storiesChannelId;

  function webhookText(channelId: string | null, noun: "posts" | "stories"): string {
    if (!channelId) return "Escolha um canal primeiro.";
    const createdAt = webhooks.get(channelId);
    if (createdAt) return `Criado em ${formatDateTime(createdAt)}.`;
    return `Será criado no primeiro envio. Se o bot não tiver “Gerenciar Webhooks” no canal, os ${noun} saem com o nome do bot até a permissão ser dada.`;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <VelvetCard className="h-fit">
        <h2 className="font-display text-xl text-foreground">Canais</h2>
        <p className="mt-1 mb-5 text-sm text-ink-muted">
          Para onde vai cada post e cada story novo do Darkgram. Podem ser canais diferentes ou o mesmo.
        </p>
        <Structure bot={bot}>
          {(structure) => (
            <div className="space-y-8">
              <DarkgramChannelForm kind="posts" textChannels={structure.textChannels} current={postsChannelId} />
              <div className="border-t border-border/60 pt-6">
                <DarkgramChannelForm kind="stories" textChannels={structure.textChannels} current={storiesChannelId} />
              </div>
            </div>
          )}
        </Structure>
      </VelvetCard>

      <VelvetCard className="h-fit">
        <h2 className="font-display text-xl text-foreground">Como aparece no Discord</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-muted">
          <li>• Posts e stories saem com o <span className="text-foreground">nome e a foto do personagem</span>, não com o nome do bot.</li>
          <li>• As imagens vão anexadas, a legenda vai no embed e o botão “Ver no Darkgram” leva ao site (pede login).</li>
          <li>• O story mostra quando some. Ao vencer ou ser apagado no site, a mensagem também sai do Discord.</li>
          <li>• Post apagado no site é apagado no Discord.</li>
          <li>• Para isso, só o avatar do perfil fica com um link público. As imagens continuam privadas.</li>
        </ul>
        <div className="mt-5 space-y-3 border-t border-border/60 pt-4">
          {sameChannel ? (
            <StatusLine done={webhooks.has(postsChannelId!)} title="Webhook do Darkgram" text={webhookText(postsChannelId, "posts")} />
          ) : (
            <>
              <StatusLine
                done={Boolean(postsChannelId && webhooks.has(postsChannelId))}
                title="Webhook dos posts"
                text={webhookText(postsChannelId, "posts")}
              />
              <StatusLine
                done={Boolean(storiesChannelId && webhooks.has(storiesChannelId))}
                title="Webhook dos stories"
                text={webhookText(storiesChannelId, "stories")}
              />
            </>
          )}
        </div>
      </VelvetCard>
    </div>
  );
}

// ---------------------------------------------------------------
// Peças
// ---------------------------------------------------------------

function Structure({
  bot,
  children,
}: {
  bot: BotState;
  children: (structure: NonNullable<BotState["structure"]>) => React.ReactNode;
}) {
  if (bot.structure) return <>{children(bot.structure)}</>;
  if (bot.structureError) {
    return (
      <p className="text-sm text-accent-crimson-bright">
        Não consegui ler o servidor. O bot pode ter sido removido. Use Reconectar com Discord na aba Conexão.
      </p>
    );
  }
  return <p className="text-sm text-ink-muted">Disponível depois de conectar o servidor na aba Conexão.</p>;
}

function FunctionRow({ icon: Icon, title, ok, text, href }: { icon: typeof Drama; title: string; ok: boolean; text: string; href: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className={cn("mt-0.5 size-4 shrink-0", ok ? "text-ornament-gold" : "text-ink-muted")} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <dt className="text-foreground">{title}</dt>
        <dd className="text-xs text-ink-muted">{text}</dd>
      </div>
      <Link href={href} className="shrink-0 text-xs text-ornament-gold hover:underline">
        Configurar
      </Link>
    </div>
  );
}

function StatusLine({ done, title, text }: { done: boolean; title: string; text: string }) {
  const Icon = done ? CheckCircle2 : CircleDashed;
  return (
    <div className="flex gap-3">
      <Icon className={cn("mt-0.5 size-4 shrink-0", done ? "text-ornament-gold" : "text-ink-muted")} aria-hidden="true" />
      <div>
        <p className="text-sm text-foreground">
          {title}
          <span className="sr-only">{done ? " — concluído" : " — pendente"}</span>
        </p>
        <p className="text-xs text-ink-muted">{text}</p>
      </div>
    </div>
  );
}
