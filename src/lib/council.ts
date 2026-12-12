import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireUser, DEFAULT_CHRONICLE_SLUG } from "@/lib/characters";
import type { CharacterStatus } from "@/types/character";

/**
 * Papel de staff só é lido de chronicle_memberships (nunca de
 * user_metadata/client) — docs/DATA_MODEL.md §5.1. Visitante ou jogador
 * comum que tentar acessar /app/conselho cai em notFound(), igual a
 * qualquer outra rota sem autorização — nunca um aviso que confirme a
 * existência da ferramenta para quem não deveria vê-la.
 */
export async function requireCouncilStaff() {
  const { supabase, user } = await requireUser();

  const { data: chronicle } = await supabase
    .from("chronicles")
    .select("id, name, settings")
    .eq("slug", DEFAULT_CHRONICLE_SLUG)
    .maybeSingle();

  if (!chronicle) notFound();

  const { data: membership } = await supabase
    .from("chronicle_memberships")
    .select("role")
    .eq("chronicle_id", chronicle.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || (membership.role !== "storyteller" && membership.role !== "admin")) {
    notFound();
  }

  return { supabase, user, chronicle, role: membership.role };
}

/**
 * Só para decidir se o atalho "Conselho" aparece no topo — nunca como
 * autorização (as rotas do Conselho continuam em requireCouncilStaff).
 * Papel lido de chronicle_memberships, como em requireCouncilStaff.
 */
export const isCouncilStaff = cache(async (): Promise<boolean> => {
  try {
    const { supabase, user } = await requireUser();
    const { data: chronicle } = await supabase
      .from("chronicles")
      .select("id")
      .eq("slug", DEFAULT_CHRONICLE_SLUG)
      .maybeSingle();
    if (!chronicle) return false;

    const { data: membership } = await supabase
      .from("chronicle_memberships")
      .select("role")
      .eq("chronicle_id", chronicle.id)
      .eq("user_id", user.id)
      .maybeSingle();
    return membership?.role === "storyteller" || membership?.role === "admin";
  } catch {
    return false;
  }
});

export async function getReviewQueue(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
) {
  const { data: characters } = await supabase
    .from("characters")
    .select("id, name, clan_id, lineage, status, owner_id, created_at")
    .eq("chronicle_id", chronicleId)
    .in("status", ["submitted", "changes_requested"])
    .order("created_at", { ascending: true });

  if (!characters || characters.length === 0) return [];

  const ownerIds = [...new Set(characters.map((c) => c.owner_id))];
  const { data: owners } = await supabase.from("public_profiles").select("id, username").in("id", ownerIds);
  const ownerById = new Map((owners ?? []).map((o) => [o.id, o.username]));

  return characters.map((c) => ({ ...c, ownerUsername: ownerById.get(c.owner_id) ?? "desconhecido" }));
}

export async function getReviewHistory(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data } = await supabase
    .from("review_events")
    .select("*")
    .eq("character_id", characterId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getCharacterForReview(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data: character } = await supabase.from("characters").select("*").eq("id", characterId).maybeSingle();
  if (!character) notFound();

  const [{ data: owner }, { data: clan }] = await Promise.all([
    supabase.from("public_profiles").select("username").eq("id", character.owner_id).maybeSingle(),
    character.clan_id
      ? supabase.from("reference_clans").select("name, disciplines").eq("id", character.clan_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return { character, ownerUsername: owner?.username ?? "desconhecido", clanName: clan?.name ?? null };
}

export async function getNarratorPowers(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data } = await supabase
    .from("character_powers")
    .select("*")
    .eq("character_id", characterId)
    .not("granted_by_narrator_id", "is", null);
  return data ?? [];
}

/**
 * Lista completa de personagens da crônica (não só a fila de
 * avaliação) — para staff navegar/consultar qualquer ficha, incluindo
 * rascunhos, aprovados, publicados e arquivados.
 */
export async function getAllCharacters(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
  statusFilter?: CharacterStatus,
) {
  let query = supabase
    .from("characters")
    .select("id, name, clan_id, lineage, status, owner_id, created_at, updated_at")
    .eq("chronicle_id", chronicleId)
    .order("updated_at", { ascending: false });

  if (statusFilter) query = query.eq("status", statusFilter);

  const { data: characters } = await query;
  if (!characters || characters.length === 0) return [];

  const ownerIds = [...new Set(characters.map((c) => c.owner_id))];
  const { data: owners } = await supabase.from("public_profiles").select("id, username").in("id", ownerIds);
  const ownerById = new Map((owners ?? []).map((o) => [o.id, o.username]));

  return characters.map((c) => ({ ...c, ownerUsername: ownerById.get(c.owner_id) ?? "desconhecido" }));
}

/** Membros da crônica com username — para o painel de gestão de papéis (admin). */
export async function getChronicleMembers(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
) {
  const { data: memberships } = await supabase
    .from("chronicle_memberships")
    .select("user_id, role, created_at")
    .eq("chronicle_id", chronicleId)
    .order("created_at", { ascending: true });

  if (!memberships || memberships.length === 0) return [];

  const userIds = memberships.map((m) => m.user_id);
  const { data: profiles } = await supabase.from("public_profiles").select("id, username").in("id", userIds);
  const usernameById = new Map((profiles ?? []).map((p) => [p.id, p.username]));

  return memberships.map((m) => ({ ...m, username: usernameById.get(m.user_id) ?? "desconhecido" }));
}

/**
 * Jogadores (não-staff) com contagem de personagens — a listagem
 * "Jogadores" do painel precisa saber quantos personagens cada um tem
 * sem obrigar staff a abrir cada perfil individualmente.
 */
export async function getPlayersWithCharacterCounts(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
) {
  const [members, { data: characters }] = await Promise.all([
    getChronicleMembers(supabase, chronicleId),
    supabase.from("characters").select("owner_id, status").eq("chronicle_id", chronicleId),
  ]);

  const countsByOwner = new Map<string, { active: number; archived: number }>();
  for (const c of characters ?? []) {
    const entry = countsByOwner.get(c.owner_id) ?? { active: 0, archived: 0 };
    if (c.status === "archived") entry.archived += 1;
    else entry.active += 1;
    countsByOwner.set(c.owner_id, entry);
  }

  return members.map((m) => ({
    ...m,
    characterCounts: countsByOwner.get(m.user_id) ?? { active: 0, archived: 0 },
  }));
}

/** Perfil completo de um jogador para a página de detalhe (/app/conselho/jogadores/[userId]). */
export async function getPlayerDetail(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
  userId: string,
) {
  const [{ data: profile }, { data: membership }, { data: characters }, notes] = await Promise.all([
    supabase.from("public_profiles").select("id, username, display_name, bio, created_at").eq("id", userId).maybeSingle(),
    supabase
      .from("chronicle_memberships")
      .select("role, created_at")
      .eq("chronicle_id", chronicleId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("characters")
      .select("id, name, clan_id, lineage, status, created_at")
      .eq("chronicle_id", chronicleId)
      .eq("owner_id", userId)
      .order("created_at", { ascending: false }),
    getPlayerNotes(supabase, chronicleId, userId),
  ]);

  if (!profile || !membership) notFound();

  return { profile, role: membership.role, memberSince: membership.created_at, characters: characters ?? [], notes };
}

/** Resolve username de uma lista de author_id, uma consulta só, nunca uma por nota. */
export async function resolveAuthorUsernames(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  authorIds: (string | null)[],
) {
  const ids = [...new Set(authorIds.filter((id): id is string => id !== null))];
  if (ids.length === 0) return new Map<string, string>();
  const { data: profiles } = await supabase.from("public_profiles").select("id, username").in("id", ids);
  return new Map((profiles ?? []).map((p) => [p.id, p.username]));
}

/**
 * Notas privadas de staff sobre um jogador (comportamento/moderação),
 * mais recentes primeiro, cada uma com a thread de atualizações
 * (player_note_entries) em ordem cronológica.
 */
export async function getPlayerNotes(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
  subjectUserId: string,
) {
  const { data: notes } = await supabase
    .from("player_notes")
    .select("id, category, title, body, author_id, created_at")
    .eq("chronicle_id", chronicleId)
    .eq("subject_user_id", subjectUserId)
    .order("created_at", { ascending: false });

  if (!notes || notes.length === 0) return [];

  const { data: entries } = await supabase
    .from("player_note_entries")
    .select("id, note_id, body, author_id, created_at")
    .in("note_id", notes.map((n) => n.id))
    .order("created_at", { ascending: true });

  const usernameById = await resolveAuthorUsernames(supabase, [
    ...notes.map((n) => n.author_id),
    ...(entries ?? []).map((e) => e.author_id),
  ]);

  const entriesByNoteId = new Map<string, { id: string; body: string; authorUsername: string; created_at: string }[]>();
  for (const e of entries ?? []) {
    const list = entriesByNoteId.get(e.note_id) ?? [];
    list.push({
      id: e.id,
      body: e.body,
      authorUsername: e.author_id ? (usernameById.get(e.author_id) ?? "desconhecido") : "desconhecido",
      created_at: e.created_at,
    });
    entriesByNoteId.set(e.note_id, list);
  }

  return notes.map((n) => ({
    ...n,
    entries: entriesByNoteId.get(n.id) ?? [],
    authorUsername: n.author_id ? (usernameById.get(n.author_id) ?? "desconhecido") : "desconhecido",
  }));
}

/** Contadores agregados para os cards de Visão Geral. */
export async function getDashboardOverview(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
) {
  const [{ data: characters }, { data: memberships }] = await Promise.all([
    supabase.from("characters").select("status").eq("chronicle_id", chronicleId),
    supabase.from("chronicle_memberships").select("role").eq("chronicle_id", chronicleId),
  ]);

  const byStatus = { draft: 0, submitted: 0, changes_requested: 0, approved: 0, published: 0, archived: 0 };
  for (const c of characters ?? []) byStatus[c.status as CharacterStatus] += 1;

  const byRole = { player: 0, storyteller: 0, admin: 0 };
  for (const m of memberships ?? []) byRole[m.role as keyof typeof byRole] += 1;

  return {
    pendingReview: byStatus.submitted + byStatus.changes_requested,
    published: byStatus.published,
    activeCharacters: (characters ?? []).length - byStatus.archived,
    totalPlayers: byRole.player + byRole.storyteller + byRole.admin,
    staffCount: byRole.storyteller + byRole.admin,
  };
}

/** Atividade recente de moderação (aprovações, arquivamentos de staff, mudanças de papel). */
export async function getRecentAuditEvents(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chronicleId: string,
  limit = 30,
) {
  const { data: events } = await supabase
    .from("audit_events")
    .select("id, actor_id, character_id, action, justification, payload, created_at")
    .eq("chronicle_id", chronicleId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!events || events.length === 0) return [];

  const actorIds = [...new Set(events.map((e) => e.actor_id).filter((id): id is string => id !== null))];
  const { data: profiles } = await supabase.from("public_profiles").select("id, username").in("id", actorIds);
  const usernameById = new Map((profiles ?? []).map((p) => [p.id, p.username]));

  return events.map((e) => ({
    ...e,
    actorUsername: e.actor_id ? (usernameById.get(e.actor_id) ?? "desconhecido") : "desconhecido",
  }));
}

/** Notas privadas de staff sobre uma ficha específica, mais recentes primeiro — organizadas como cards na UI. */
export async function getCharacterNotes(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data: notes } = await supabase
    .from("character_notes")
    .select("id, category, title, body, author_id, created_at")
    .eq("character_id", characterId)
    .order("created_at", { ascending: false });

  if (!notes || notes.length === 0) return [];

  const { data: entries } = await supabase
    .from("character_note_entries")
    .select("id, note_id, body, author_id, created_at")
    .in("note_id", notes.map((n) => n.id))
    .order("created_at", { ascending: true });

  const usernameById = await resolveAuthorUsernames(supabase, [
    ...notes.map((n) => n.author_id),
    ...(entries ?? []).map((e) => e.author_id),
  ]);

  const entriesByNoteId = new Map<string, { id: string; body: string; authorUsername: string; created_at: string }[]>();
  for (const e of entries ?? []) {
    const list = entriesByNoteId.get(e.note_id) ?? [];
    list.push({
      id: e.id,
      body: e.body,
      authorUsername: e.author_id ? (usernameById.get(e.author_id) ?? "desconhecido") : "desconhecido",
      created_at: e.created_at,
    });
    entriesByNoteId.set(e.note_id, list);
  }

  return notes.map((n) => ({
    ...n,
    entries: entriesByNoteId.get(n.id) ?? [],
    authorUsername: n.author_id ? (usernameById.get(n.author_id) ?? "desconhecido") : "desconhecido",
  }));
}

/** Inscrições na lista de espera pré-abertura, mais recentes primeiro. */
export async function getWaitlistEntries(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"]) {
  const { data } = await supabase
    .from("waitlist_entries")
    .select("id, email, discord_username, created_at")
    .order("created_at", { ascending: false });
  return data ?? [];
}
