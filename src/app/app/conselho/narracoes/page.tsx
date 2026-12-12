import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  FileText,
  FolderTree,
  Hash,
  Hourglass,
  Inbox,
  RefreshCw,
  Server,
  Swords,
  Users,
} from "lucide-react";
import { NarrationBotSettingsForm } from "@/components/vermillion/narration-bot-settings-form";
import { DarkgramChannelForm } from "@/components/darkgram/darkgram-channel-form";
import { NarrationCatalogAdmin } from "@/components/vermillion/narration-catalog-admin";
import { NarrationEmbedEditor } from "@/components/vermillion/narration-embed-editor";
import {
  StaffTable,
  StaffTableHead,
  StaffTableRow,
  StaffTableCell,
  StaffEmptyState,
} from "@/components/vermillion/staff-table";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { requireCouncilStaff } from "@/lib/council";
import {
  buildDiscordConfig,
  getDiscordCredentials,
  missingDiscordCredentialKeys,
  type DiscordBotSettings,
} from "@/lib/discord/config";
import { formatDateTime, panelEmbedFromSettings } from "@/lib/discord/narration-ui";
import { OAUTH_CALLBACK_PATH, OAUTH_CONNECT_PATH } from "@/lib/discord/oauth";
import { loadBotSettings, loadGuildStructure, type GuildStructure } from "@/lib/discord/settings";
import {
  getNarrationTicketStats,
  listNarrationCatalog,
  listNarrationTickets,
  type NarrationTicket,
} from "@/lib/narration";
import { getSiteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";

const BASE_PATH = "/app/conselho/narracoes";

const TABS = [
  { slug: "visao-geral", label: "Visão geral" },
  { slug: "pedidos", label: "Pedidos" },
  { slug: "npcs", label: "NPCs" },
  { slug: "cenarios", label: "Cenários" },
  { slug: "configuracao", label: "Configuração" },
  { slug: "embed", label: "Embed" },
] as const;

type TabSlug = (typeof TABS)[number]["slug"];

const tabHref = (slug: TabSlug) => `${BASE_PATH}?aba=${slug}`;

/** Estado do bot montado uma vez por request e compartilhado pelas abas. */
async function loadBotState(settings: DiscordBotSettings | null) {
  const credentials = getDiscordCredentials();
  let structure: GuildStructure | null = null;
  let structureError = false;

  if (credentials && settings?.guild_id) {
    try {
      structure = await loadGuildStructure(credentials, settings.guild_id);
    } catch (error) {
      console.error("[discord-narration] guild structure", error);
      structureError = true;
    }
  }

  const find = (list: GuildStructure["categories"] | undefined, id: string | null | undefined) =>
    id ? (list?.find((item) => item.id === id) ?? null) : null;

  return {
    credentials,
    missingCredentialKeys: missingDiscordCredentialKeys(),
    structure,
    structureError,
    ready: buildDiscordConfig(credentials, settings) !== null,
    category: find(structure?.categories, settings?.narration_category_id),
    panelChannel: find(structure?.textChannels, settings?.panel_channel_id),
    roles: (settings?.narrator_role_ids ?? []).map(
      (id) => structure?.roles.find((r) => r.id === id) ?? { id, label: "Cargo removido", color: null },
    ),
  };
}

type BotState = Awaited<ReturnType<typeof loadBotState>>;

export default async function ConselhoNarracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; discord?: string }>;
}) {
  const { supabase } = await requireCouncilStaff();
  const { aba, discord } = await searchParams;
  const tab: TabSlug = TABS.some((t) => t.slug === aba) ? (aba as TabSlug) : "visao-geral";

  const settings = await loadBotSettings(supabase);
  const needsBot = tab === "visao-geral" || tab === "configuracao" || tab === "embed";
  const bot = needsBot ? await loadBotState(settings) : null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-badge text-[0.7rem] uppercase tracking-[0.2em] text-ink-muted">Bot do Discord</p>
          <h1 className="mt-1 font-display text-3xl text-foreground md:text-4xl">Narrações</h1>
        </div>
        {settings?.guild_name ? (
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <Server className="size-3.5" aria-hidden="true" />
            {settings.guild_name}
          </p>
        ) : null}
      </div>

      <nav aria-label="Seções de narração" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.slug}
            href={tabHref(t.slug)}
            aria-current={tab === t.slug ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-4 py-2 font-badge text-[0.7rem] uppercase tracking-[0.1em] transition-colors",
              tab === t.slug
                ? "border-ornament-gold text-foreground"
                : "border-transparent text-ink-muted hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "visao-geral" && bot ? (
          <OverviewSection
            settings={settings}
            bot={bot}
            stats={await getNarrationTicketStats(supabase)}
            recent={await listNarrationTickets(supabase, 5)}
          />
        ) : null}
        {tab === "pedidos" ? <TicketsSection tickets={await listNarrationTickets(supabase)} /> : null}
        {tab === "npcs" ? (
          <NarrationCatalogAdmin kind="npc" items={await listNarrationCatalog(supabase, "npc")} />
        ) : null}
        {tab === "cenarios" ? (
          <NarrationCatalogAdmin kind="scene" items={await listNarrationCatalog(supabase, "scene")} />
        ) : null}
        {tab === "configuracao" && bot ? <ConfigSection settings={settings} bot={bot} discordStatus={discord} /> : null}
        {tab === "embed" && bot ? (
          <NarrationEmbedEditor
            initial={panelEmbedFromSettings(settings)}
            canPublish={bot.ready}
            published={Boolean(settings?.panel_message_id)}
            channelLabel={bot.panelChannel?.label ?? null}
          />
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Visão geral
// ---------------------------------------------------------------

function OverviewSection({
  settings,
  bot,
  stats,
  recent,
}: {
  settings: DiscordBotSettings | null;
  bot: BotState;
  stats: Awaited<ReturnType<typeof getNarrationTicketStats>>;
  recent: NarrationTicket[];
}) {
  const steps: { label: string; done: boolean; tab: TabSlug }[] = [
    { label: "Credenciais do bot", done: bot.missingCredentialKeys.length === 0, tab: "configuracao" },
    { label: "Servidor conectado", done: Boolean(settings?.guild_id), tab: "configuracao" },
    {
      label: "Categoria, canal e cargos",
      done: Boolean(
        settings?.narration_category_id && settings?.panel_channel_id && settings?.narrator_role_ids.length,
      ),
      tab: "configuracao",
    },
    { label: "Painel enviado ao Discord", done: Boolean(settings?.panel_message_id), tab: "embed" },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <div className="space-y-6">
      <VelvetCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5 rounded-full",
              bot.ready ? "bg-ornament-gold shadow-[0_0_10px] shadow-ornament-gold/60" : "bg-accent-crimson-bright",
            )}
          />
          <div>
            <p className="font-display text-lg text-foreground">
              {bot.ready ? "Bot pronto para receber pedidos" : "Configuração incompleta"}
            </p>
            <p className="text-xs text-ink-muted">
              {bot.ready
                ? settings?.panel_message_id
                  ? `Painel ativo em ${bot.panelChannel?.label ?? "canal configurado"}.`
                  : "Falta enviar o painel ao canal na aba Embed."
                : `${doneCount} de ${steps.length} passos concluídos.`}
            </p>
          </div>
        </div>
        {bot.structureError ? (
          <p className="text-xs text-accent-crimson-bright">
            Não consegui ler o servidor — o bot pode ter sido removido. Reconecte na aba Configuração.
          </p>
        ) : null}
      </VelvetCard>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Hourglass} label="Aguardando narrador" value={stats.open} highlight={stats.open > 0} />
        <StatCard icon={Swords} label="Em narração" value={stats.claimed} />
        <StatCard icon={CheckCircle2} label="Fechados (7 dias)" value={stats.closedLast7Days} />
        <StatCard icon={Inbox} label="Pedidos no total" value={stats.total} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <VelvetCard>
          <h2 className="font-display text-xl text-foreground">Configuração atual</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <SummaryRow icon={Server} label="Servidor" value={settings?.guild_name ?? null} />
            <SummaryRow icon={FolderTree} label="Categoria" value={bot.category?.label ?? null} />
            <SummaryRow icon={Hash} label="Canal do painel" value={bot.panelChannel?.label ?? null} />
            <div className="flex gap-3">
              <dt className="flex w-36 shrink-0 items-center gap-2 text-ink-muted">
                <Users className="size-3.5" aria-hidden="true" /> Cargos marcados
              </dt>
              <dd className="flex flex-wrap gap-1.5">
                {bot.roles.length === 0 ? <span className="text-ink-muted">—</span> : null}
                {bot.roles.map((role) => (
                  <span
                    key={role.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs text-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-ink-muted"
                      style={role.color ? { backgroundColor: role.color } : undefined}
                    />
                    {role.label}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
          <Link
            href={tabHref("configuracao")}
            className="mt-5 inline-flex items-center gap-1 text-xs text-ornament-gold hover:underline"
          >
            Editar configuração <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </VelvetCard>

        <VelvetCard>
          <h2 className="font-display text-xl text-foreground">Primeiros passos</h2>
          <ol className="mt-4 space-y-2.5">
            {steps.map((step, index) => {
              const Icon = step.done ? CheckCircle2 : CircleDashed;
              return (
                <li key={step.label} className="flex items-center gap-3 text-sm">
                  <Icon
                    className={cn("size-4 shrink-0", step.done ? "text-ornament-gold" : "text-ink-muted")}
                    aria-hidden="true"
                  />
                  <span
                    className={step.done ? "text-ink-muted line-through decoration-ink-muted/40" : "text-foreground"}
                  >
                    {index + 1}. {step.label}
                  </span>
                  {!step.done ? (
                    <Link href={tabHref(step.tab)} className="ml-auto text-xs text-ornament-gold hover:underline">
                      Resolver
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </VelvetCard>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl text-foreground">Pedidos recentes</h2>
          <Link
            href={tabHref("pedidos")}
            className="inline-flex items-center gap-1 text-xs text-ornament-gold hover:underline"
          >
            Ver todos <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
        {recent.length === 0 ? (
          <StaffEmptyState>Nenhum pedido de narração ainda.</StaffEmptyState>
        ) : (
          <ul className="divide-y divide-border/60 rounded-sm border border-border">
            {recent.map((ticket) => (
              <li key={ticket.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <TicketStatus status={ticket.status} />
                <span className="text-foreground">{ticket.discord_username}</span>
                <span className="text-ink-muted">
                  {ticket.scene_name}
                  {ticket.npc_name ? ` · ${ticket.npc_name}` : ""}
                </span>
                <span className="ml-auto text-xs tabular-nums text-ink-muted">{formatDateTime(ticket.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: typeof Inbox;
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <VelvetCard className={cn(highlight && "border-accent-crimson-bright/40")}>
      <p className="flex items-center gap-2 font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </p>
      <p
        className={cn(
          "mt-2 font-display text-4xl tabular-nums",
          highlight ? "text-accent-crimson-bright" : "text-foreground",
        )}
      >
        {value}
      </p>
    </VelvetCard>
  );
}

function SummaryRow({ icon: Icon, label, value }: { icon: typeof Inbox; label: string; value: string | null }) {
  return (
    <div className="flex gap-3">
      <dt className="flex w-36 shrink-0 items-center gap-2 text-ink-muted">
        <Icon className="size-3.5" aria-hidden="true" /> {label}
      </dt>
      <dd className={value ? "text-foreground" : "text-ink-muted"}>{value ?? "—"}</dd>
    </div>
  );
}

// ---------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------

const OAUTH_FEEDBACK: Record<string, { tone: "ok" | "error"; text: string }> = {
  conectado: { tone: "ok", text: "Servidor conectado. Agora escolha a categoria, o canal e os cargos." },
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

async function ConfigSection({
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
            feedback.tone === "ok"
              ? "border-ornament-gold/40 text-foreground"
              : "border-accent-crimson-bright/40 text-accent-crimson-bright",
          )}
        >
          {feedback.text}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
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

        <VelvetCard>
          <h2 className="font-display text-xl text-foreground">Canais e cargos</h2>
          <p className="mt-1 mb-5 text-sm text-ink-muted">
            O que fica salvo aqui vale até alguém mudar — reconectar o mesmo servidor não apaga nada.
          </p>
          {bot.structure ? (
            <NarrationBotSettingsForm
              categories={bot.structure.categories}
              textChannels={bot.structure.textChannels}
              roles={bot.structure.roles}
              current={{
                categoryId: settings?.narration_category_id ?? null,
                panelChannelId: settings?.panel_channel_id ?? null,
                narratorRoleIds: settings?.narrator_role_ids ?? [],
              }}
            />
          ) : bot.structureError ? (
            <p className="text-sm text-accent-crimson-bright">
              Não consegui ler o servidor. O bot pode ter sido removido — use Reconectar com Discord.
            </p>
          ) : (
            <p className="text-sm text-ink-muted">Disponível depois de conectar o servidor.</p>
          )}
        </VelvetCard>

        <VelvetCard>
          <h2 className="font-display text-xl text-foreground">Darkgram</h2>
          <p className="mt-1 mb-5 text-sm text-ink-muted">Para onde vão os posts da rede social dos personagens.</p>
          {bot.structure ? (
            <DarkgramChannelForm textChannels={bot.structure.textChannels} current={settings?.darkgram_channel_id ?? null} />
          ) : (
            <p className="text-sm text-ink-muted">Disponível depois de conectar o servidor.</p>
          )}
        </VelvetCard>
      </div>
    </div>
  );
}

function StatusLine({ done, title, text }: { done: boolean; title: string; text: string }) {
  const Icon = done ? CheckCircle2 : CircleDashed;
  return (
    <div className="flex gap-3">
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", done ? "text-ornament-gold" : "text-ink-muted")}
        aria-hidden="true"
      />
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

// ---------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------

const STATUS = {
  open: {
    label: "Aguardando",
    icon: Hourglass,
    className: "text-accent-crimson-bright border-accent-crimson-bright/40",
  },
  claimed: { label: "Em narração", icon: Swords, className: "text-ornament-gold border-ornament-gold/40" },
  closed: { label: "Fechado", icon: CheckCircle2, className: "text-ink-muted border-border" },
} as const;

function TicketStatus({ status }: { status: NarrationTicket["status"] }) {
  const { label, icon: Icon, className } = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border bg-surface-wine/80 px-2 py-0.5 font-badge text-[0.65rem] uppercase tracking-[0.1em]",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

function TicketsSection({ tickets }: { tickets: NarrationTicket[] }) {
  if (tickets.length === 0) {
    return <StaffEmptyState>Nenhum pedido de narração ainda.</StaffEmptyState>;
  }

  const active = tickets.filter((t) => t.status !== "closed").length;

  return (
    <div>
      <p className="mb-4 text-sm text-ink-muted">
        {active} {active === 1 ? "pedido ativo" : "pedidos ativos"} · {tickets.length} no total (últimos 200).
      </p>
      <StaffTable>
        <StaffTableHead
          columns={["Jogador", "Cenário / NPC", "Motivo", "Status", "Narrador", "Aberto em", "Histórico"]}
        />
        <tbody>
          {tickets.map((ticket) => (
            <StaffTableRow key={ticket.id}>
              <StaffTableCell>{ticket.discord_username}</StaffTableCell>
              <StaffTableCell>
                <p>{ticket.scene_name}</p>
                <p className="text-xs text-ink-muted">{ticket.npc_name ?? "Sem NPC"}</p>
              </StaffTableCell>
              <StaffTableCell className="max-w-[280px] text-ink-muted">
                <p className="line-clamp-2" title={ticket.reason}>
                  {ticket.reason}
                </p>
              </StaffTableCell>
              <StaffTableCell>
                <TicketStatus status={ticket.status} />
              </StaffTableCell>
              <StaffTableCell className="text-ink-muted">{ticket.claimed_by_username ?? "—"}</StaffTableCell>
              <StaffTableCell className="whitespace-nowrap tabular-nums text-ink-muted">
                {formatDateTime(ticket.created_at)}
              </StaffTableCell>
              <StaffTableCell>
                {ticket.transcript_storage_path ? (
                  <div className="flex items-center gap-3 whitespace-nowrap text-xs">
                    <a
                      href={`${BASE_PATH}/historico/${ticket.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-ornament-gold hover:underline"
                    >
                      <FileText className="size-3.5" aria-hidden="true" /> Ver
                    </a>
                    <a
                      href={`${BASE_PATH}/historico/${ticket.id}?baixar=1`}
                      className="text-ink-muted hover:text-foreground hover:underline"
                    >
                      Baixar .txt
                    </a>
                  </div>
                ) : (
                  <span className="text-xs text-ink-muted">{ticket.status === "closed" ? "Sem histórico" : "—"}</span>
                )}
              </StaffTableCell>
            </StaffTableRow>
          ))}
        </tbody>
      </StaffTable>
    </div>
  );
}
