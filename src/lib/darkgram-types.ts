/** Tipos e constantes do Darkgram compartilhados entre servidor e cliente. */

export const DARKGRAM_BUCKET = "social";
export const ACTIVE_PROFILE_COOKIE = "darkgram_perfil";
export const MAX_POST_IMAGES = 3;
export const MAX_PHOTO_TAGS = 20;
export const MAX_LOCATION_NAME = 100;

export interface TaggableLocation {
  id: string;
  name: string;
  /** Região ou tipo, para diferenciar na lista. */
  hint: string | null;
  /** Sub-aba do Códice (agrupa a lista). */
  category: string;
}
export const MAX_CAPTION = 2200;
export const MAX_COMMENT = 1000;
export const MAX_SUBTITLE = 60;
export const MAX_BIO = 300;
/** Teto dos números de cenário dos NPCs (igual aos checks do banco). */
export const MAX_EXTRA_COUNT = 9_999_999;
export const HANDLE_PATTERN = /^[a-z0-9._]{3,30}$/;

export interface DarkgramProfile {
  id: string;
  handle: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  isPrivate?: boolean;
  avatarPath: string | null;
  kind: "character" | "npc" | "location" | "other";
  customSubtitle: string | null;
  /** Subtítulo escolhido ou, por padrão, o clã do personagem. */
  subtitle: string | null;
  /** Personagem arquivado: perfil somente leitura. */
  memorial: boolean;
  characterId: string | null;
  npcId: string | null;
  locationId: string | null;
}

export interface DarkgramMedia {
  url: string;
  width: number | null;
  height: number | null;
}

export interface DarkgramPost {
  id: string;
  caption: string | null;
  publishedAt: string;
  author: DarkgramProfile;
  media: DarkgramMedia[];
  /** Curtidas reais somadas às de cenário, inclusive as automáticas de jogadores. */
  likeCount: number;
  isPinned: boolean;
  canEdit: boolean;
  extraLikes: number;
  likedByActive: boolean;
  commentCount: number;
  /** Local da foto (como no Instagram): do Códice, com link, ou um nome livre. */
  location: { name: string; href: string | null } | null;
  /** Pessoas marcadas na foto (só perfis que o autor seguia ao postar). */
  tagged: DarkgramProfile[];
  canDelete: boolean;
}

export interface DarkgramComment {
  id: string;
  body: string;
  createdAt: string;
  author: DarkgramProfile;
  canDelete: boolean;
}

/** "agora", "há 5 min", "há 3 h", "há 2 d", depois a data. */
export function relativeTime(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `há ${d} d`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: d > 300 ? "numeric" : undefined });
}

/** Sugestão de @ a partir do nome: minúsculas, sem acento, pontos no lugar de espaços. */
export function suggestHandle(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s._]/g, "")
    .trim()
    .replace(/\s+/g, ".")
    .slice(0, 30);
}

export const MAX_STORY_CAPTION = 200;
export const STORY_DURATION_MS = 5000;

export interface DarkgramStory {
  id: string;
  url: string;
  caption: string | null;
  createdAt: string;
  closeOnly?: boolean;
  expiresAt: string;
  seen: boolean;
}

export interface DarkgramStoryGroup {
  profile: DarkgramProfile;
  stories: DarkgramStory[];
  allSeen: boolean;
  /** Story do perfil ATIVO: não conta visualização de si mesmo. */
  own: boolean;
  /** Perfil que o usuário pode operar (o seu ou, para a staff, um NPC): vê quem assistiu e pode apagar. */
  canManage: boolean;
}

export interface DarkgramNotification {
  id: string;
  kind: "like" | "comment" | "follow" | "mention" | "tag" | "request" | "accepted";
  actor: DarkgramProfile;
  postId: string | null;
  postThumb: string | null;
  commentPreview: string | null;
  createdAt: string;
  read: boolean;
}

export const REPORT_REASONS = {
  ooc: "Fora do personagem (OOC)",
  inappropriate: "Conteúdo impróprio",
  harassment: "Assédio ou ataque a jogador",
  spam: "Spam",
  other: "Outro motivo",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;
export type ReportTarget = "post" | "comment" | "story" | "profile";

export interface DarkgramStats {
  profiles: number;
  npc_profiles: number;
  posts: number;
  posts_7d: number;
  comments: number;
  likes: number;
  follows: number;
  stories_active: number;
  reports_open: number;
  discord_failed: number;
  daily: { day: string; posts: number; comments: number }[];
  top_profiles: { handle: string; display_name: string; posts: number; likes_received: number; followers: number }[];
  top_tags: { tag: string; posts: number }[];
}
