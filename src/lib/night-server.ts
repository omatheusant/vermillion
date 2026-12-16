import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/characters";
import { requireCouncilStaff } from "@/lib/council";
import type { Fields } from "./night";

const session = cache(requireUser);

export async function admin() {
  const staff = await requireCouncilStaff();
  if (staff.role !== "admin") notFound();
  return staff;
}

export async function queryNight<T>(
  section: "whispers" | "bonds" | "journal" | "mail" | "court_status",
  op: string,
  p: Fields = {},
) {
  const { supabase } = await session();
  const { data, error } = await supabase.rpc(`vm_${section}`, { op, p });
  if (error) return null;
  return data as T;
}

export async function myCharacter(wanted?: string) {
  const { supabase, user } = await session();
  const { data, error } = await supabase
    .from("characters")
    .select("id,name")
    .eq("owner_id", user.id)
    .neq("status", "archived")
    .order("created_at");
  if (error) throw Error("Não foi possível carregar seus personagens.");
  const current = wanted ? data.find((c) => c.id === wanted) : data[0];
  if (wanted && !current) notFound();
  return { current, characters: data, supabase };
}
