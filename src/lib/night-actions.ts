"use server";
import { requireCouncilStaff } from "./council";
import { z } from "zod";
import { admin, queryNight, myCharacter } from "./night-server";
import { relations, categories, type Fields } from "./night";
const id = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const rating = z.object({ pc: id, target: id, reason: text(2000) });
const entry = z.object({ pc: id, id, revision: z.number().int().min(0) });
const mailbox = z.object({ team: z.boolean(), pc: id.optional(), thread: id });
const courtScore = z.number().int().min(-5).max(5);
const operations = {
  "court_status.set": z.object({ pc: id, previous: courtScore, score: courtScore, reason: text(2000) }),
  "mail.assign": z.object({ npc: id, target: id, enable: z.boolean() }),
  "mail.send": mailbox
    .partial({ thread: true })
    .extend({ target: id.optional(), npc: id.optional(), body: text(4000) })
    .refine((v) => v.thread || v.target),
  "mail.read": mailbox.extend({ through: z.number().int().positive() }),
  "mail.archive": mailbox.extend({ archived: z.boolean() }),
  "journal.save": entry.extend({
    title: z.string().max(160),
    body: z.string().max(100000),
    category: z.string().max(80),
    pinned: z.boolean(),
  }),
  "journal.delete": entry,
  "bonds.rate": rating.extend({ score: z.number().int().min(-5).max(5) }),
  "bonds.remove": rating,
  "bonds.link": z.object({
    pc: id,
    target: id,
    kind: z.enum(relations),
    custom: z.string().trim().max(90),
    note: z.string().max(3000),
  }),
  "bonds.unlink": z.object({ pc: id, target: id }),
  "whispers.save": z.object({
    id: id.optional(),
    title: text(140),
    category: z.enum(categories),
    summary: text(500),
    body: text(30000),
    status: z.enum(["draft", "published", "archived"]),
    pinned: z.boolean(),
  }),
  "whispers.delete": z.object({ id }),
};
export async function changeNight(action: string, values: Fields) {
  if (!Object.hasOwn(operations, action)) return null;
  const parsed = operations[action as keyof typeof operations].safeParse(values);
  if (!parsed.success) return null;
  const [section, op] = action.split(".");
  if (
    action === "mail.assign" ||
    section === "whispers" ||
    action === "bonds.rate" ||
    action === "bonds.remove"
  )
    await admin();
  else if (section === "court_status" || ("team" in parsed.data && parsed.data.team)) await requireCouncilStaff();
  else if ("pc" in parsed.data && parsed.data.pc) await myCharacter(parsed.data.pc);
  else return null;
  return queryNight<string | boolean>(section as Parameters<typeof queryNight>[0], op, parsed.data);
}
