import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2, CircleDashed, FileText, Hourglass, Swords } from "lucide-react";
import { NarrationBotSettingsForm } from "@/components/vermillion/narration-bot-settings-form";
import { NarrationCatalogAdmin } from "@/components/vermillion/narration-catalog-admin";
import { NarrationPanelPublisher } from "@/components/vermillion/narration-panel-publisher";
import { StaffTable, StaffTableHead, StaffTableRow, StaffTableCell, StaffEmptyState } from "@/components/vermillion/staff-table";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { requireCouncilStaff } from "@/lib/council";
import {
  buildDiscordConfig,
  getDiscordCredentials,
  missingDiscordCredentialKeys,
  missingSettingsLabels,
  type DiscordBotSettings,
} from "@/lib/discord/config";
import { formatDateTime } from "@/lib/discord/narration-ui";
import { OAUTH_CALLBACK_PATH, OAUTH_CONNECT_PATH } from "@/lib/discord/oauth";
import { loadBotSettings, loadGuildStructure, type GuildStructure } from "@/lib/discord/settings";
import { listNarrationCatalog, listNarrationTickets, type NarrationTicket } from "@/lib/narration";
import { getSiteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";

const TABS = [
  { slug: "pedidos", label: "Pedidos" },
  { slug: "npcs", label: "NPCs" },
  { slug: "cenarios", label: "Cenários" },
  { slug: "configuracao", label: "Configuração" },
] as const;

type TabSlug = (typeof TABS)[number]["slug"];

export default async function ConselhoNarracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; discord?: string }>;
}) {
  const { supabase } = await requireCouncilStaff();
  const { aba, discord } = await searchParams;
  const tab: TabSlug = TABS.some((t) => t.slug === aba) ? (aba as TabSlug) : "pedidos";

  const settings = await loadBotSettings(supabase);
  const missing = [
    ...(missingDiscordCredentialKeys().length > 0 ? ["credenciais do bot"] : []),
    ...missingSettingsLabels(settings),
  ];

  return (
    <div>
      <h1 className="font-display text-3xl text-foreground md:text-4xl">Narrações</h1>
      <p className="mt-2 max-w-xl text-sm text-ink-muted">
        Pedidos abertos pelo bot no Discord e o catálogo de NPCs e cenários que aparece nos menus.
      </p>

      {missing.length > 0 && tab !== "configuracao" ? (
        <p className="mt-4 rounded-sm border border-dashed border-ornament-gold/40 px-4 py-3 text-xs text-ink-muted">
          O bot ainda não está pronto. Falta: {missing.join(", ")}.{" "}
          <Link href="/app/conselho/narracoes?aba=configuracao" className="text-ornament-gold hover:underline">
            Abrir configuração
          </Link>
        </p>
      ) : null}

      <nav aria-label="Seções de narração" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.slug}
            href={`/app/conselho/narracoes?aba=${t.slug}`}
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
        {tab === "pedidos" ? <TicketsSection tickets={await listNarrationTickets(supabase)} /> : null}
        {tab === "npcs" ? <NarrationCatalogAdmin kind="npc" items={await listNarrationCatalog(supabase, "npc")} /> : null}
        {tab === "cenarios" ? (
          <NarrationCatalogAdmin kind="scene" items={await listNarrationCatalog(supabase, "scene")} />
        ) : null}
        {tab === "configuracao" ? <ConfigSection settings={settings} discordStatus={discord} /> : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------

const OAUTH_FEEDBACK: Record<string, { tone: "ok" | "error"; text: string }> = {
  conectado: { tone: "ok", text: "Servidor conectado. Agora escolha a categoria, o canal e o cargo." },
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
  discordStatus,
}: {
  settings: DiscordBotSettings | null;
  discordStatus?: string;
}) {
  const credentials = getDiscordCredentials();
  const missingKeys = missingDiscordCredentialKeys();
  const feedback = discordStatus ? OAUTH_FEEDBACK[discordStatus] : undefined;
  const redirectUri = `${await getSiteUrl()}${OAUTH_CALLBACK_PATH}`;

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

  const fullyConfigured = buildDiscordConfig(credentials, settings) !== null;

  return (
    <div className="space-y-4">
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

      <ConfigStep number={1} title="Credenciais do bot" done={missingKeys.length === 0}>
        {missingKeys.length === 0 ? (
          <p>Aplicação, chave pública, token e client secret configurados.</p>
        ) : (
          <>
            <p>
              Preencha na Vercel (e no <span className="font-mono">.env.local</span>):{" "}
              <span className="font-mono text-foreground">{missingKeys.join(", ")}</span>.
            </p>
            <p className="mt-2">Elas ficam só no servidor e nunca aparecem aqui.</p>
          </>
        )}
        <p className="mt-2">
          No Developer Portal, em OAuth2 → Redirects, cadastre:{" "}
          <span className="break-all font-mono text-foreground">{redirectUri}</span>
        </p>
      </ConfigStep>

      <ConfigStep number={2} title="Servidor" done={Boolean(settings?.guild_id)}>
        {settings?.guild_id ? (
          <p>
            Conectado a <span className="text-foreground">{settings.guild_name ?? settings.guild_id}</span>
            {settings.connected_by_discord_username ? <> por @{settings.connected_by_discord_username}</> : null}
            {settings.connected_at ? <> em {formatDateTime(settings.connected_at)}</> : null}.
          </p>
        ) : (
          <p>
            Entre com a sua conta do Discord e escolha o servidor do Vermillion. Na mesma tela o bot é adicionado
            com as permissões de que precisa.
          </p>
        )}
        <div className="mt-3">
          {credentials ? (
            <a
              href={OAUTH_CONNECT_PATH}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[0.8rem] font-medium text-foreground transition-colors hover:border-ornament-gold/60"
            >
              {settings?.guild_id ? "Reconectar com Discord" : "Conectar com Discord"}
            </a>
          ) : (
            <span className="text-xs">Disponível depois das credenciais.</span>
          )}
        </div>
      </ConfigStep>

      <ConfigStep
        number={3}
        title="Categoria, canal e cargo"
        done={Boolean(settings?.narration_category_id && settings?.panel_channel_id && settings?.narrator_role_id)}
      >
        {structure ? (
          <NarrationBotSettingsForm
            categories={structure.categories}
            textChannels={structure.textChannels}
            roles={structure.roles}
            current={{
              categoryId: settings?.narration_category_id ?? null,
              panelChannelId: settings?.panel_channel_id ?? null,
              narratorRoleId: settings?.narrator_role_id ?? null,
            }}
          />
        ) : structureError ? (
          <p className="text-accent-crimson-bright">
            Não consegui ler o servidor. O bot pode ter sido removido — use Reconectar com Discord.
          </p>
        ) : (
          <p>Disponível depois de conectar o servidor.</p>
        )}
      </ConfigStep>

      <ConfigStep number={4} title="Painel no Discord" done={Boolean(settings?.panel_message_id)}>
        <p className="mb-3">
          Publica o embed com o botão Solicitar narração no canal escolhido. Clicar de novo atualiza a mesma
          mensagem em vez de criar outra.
        </p>
        <NarrationPanelPublisher configured={fullyConfigured} published={Boolean(settings?.panel_message_id)} />
      </ConfigStep>
    </div>
  );
}

function ConfigStep({
  number,
  title,
  done,
  children,
}: {
  number: number;
  title: string;
  done: boolean;
  children: ReactNode;
}) {
  const Icon = done ? CheckCircle2 : CircleDashed;
  return (
    <VelvetCard>
      <div className="flex items-center gap-3">
        <Icon className={cn("size-4 shrink-0", done ? "text-ornament-gold" : "text-ink-muted")} aria-hidden="true" />
        <h2 className="font-display text-lg text-foreground">
          <span className="mr-2 font-badge text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted">Passo {number}</span>
          {title}
        </h2>
        <span className="sr-only">{done ? "concluído" : "pendente"}</span>
      </div>
      <div className="mt-3 pl-7 text-sm text-ink-muted">{children}</div>
    </VelvetCard>
  );
}

// ---------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------

const STATUS = {
  open: { label: "Aguardando", icon: Hourglass, className: "text-accent-crimson-bright border-accent-crimson-bright/40" },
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
        <StaffTableHead columns={["Jogador", "Cenário / NPC", "Motivo", "Status", "Narrador", "Aberto em", "Histórico"]} />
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
                      href={`/app/conselho/narracoes/historico/${ticket.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-ornament-gold hover:underline"
                    >
                      <FileText className="size-3.5" aria-hidden="true" /> Ver
                    </a>
                    <a
                      href={`/app/conselho/narracoes/historico/${ticket.id}?baixar=1`}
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
