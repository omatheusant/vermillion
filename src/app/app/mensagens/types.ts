import type { Person } from "@/lib/night";
import type { Json } from "@/lib/supabase/database.types";
export type Contact = Person & { path?: string };
export type Media = { id: string; name: string; mime: string };
export type Letter = {
  seq: number;
  author: string;
  subject: string;
  body: string;
  recipients: string[];
  thread: string;
  sent: string;
  attached: boolean;
  starred: boolean;
  seen: boolean;
  archived: boolean;
  trash: boolean;
};
export type Message = Letter & {
  files: Media[];
  removed: boolean;
  edited: boolean;
  pinned: boolean;
  system: boolean;
  receipt: boolean;
  reply?: number;
  reactions: { person: string; emoji: string }[];
};
export type Draft = {
  draft?: string;
  to: string[];
  subject: string;
  body: string;
  files: string[];
  reply?: number;
  sent?: string;
};
export type Room = {
  id: string;
  title: string;
  description: string;
  photo: string | null;
  grouped: boolean;
  admin: boolean;
  muted: boolean;
  archived: boolean;
  pinned: boolean;
  created: string;
  sent: string;
  author: string;
  body: string;
  unread: number;
  people: { id: string; typing: boolean; admin: boolean }[];
  locked: boolean;
  open_edit: boolean;
  open_add: boolean;
};
export type Snapshot = {
  email: number;
  sms: number;
  alerts: number;
  invites: number;
  notices: string[];
  requests: { title: string; room: string; from: string }[];
  drafts: Draft[];
  mail: Letter[];
  rooms: Room[];
};
export type Run = (op: string, p?: Record<string, Json | undefined>) => Promise<Json>;
export type Session = {
  actor: string;
  account: string;
  contacts: Contact[];
  person: (id: string) => Contact;
  run: Run;
  data: Snapshot;
};
export const mediaUrl = (actor: string, file: string) => "/app/mensagens/media?" + new URLSearchParams({ actor, file });
export function when(date: string) {
  return date
    ? new Date(date).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "";
}
