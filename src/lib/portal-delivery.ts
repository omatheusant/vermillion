import "server-only";
import { createHmac } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "./supabase/admin";

const batch = z.array(z.object({ revision: z.string() }).passthrough());

export async function deliverPortalRecords() {
  const secret = process.env.NARRATORS_WEBHOOK_SECRET;
  const endpoint = process.env.NARRATORS_WEBHOOK_URL;
  if (!endpoint && !secret) return;
  if (!endpoint || !secret || !/^[a-f0-9]{64}$/.test(secret)) throw Error("Configuração incompleta do portal");
  const url = new URL(endpoint);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
    throw Error("Endereço do portal inválido");
  const admin = createAdminClient();
  async function pending(acknowledged: string[]) {
    const { data, error } = await admin.rpc("portal_delivery", { acknowledged });
    if (error) throw Error("Falha ao consultar entregas do portal");
    return batch.parse(data);
  }
  let rows = await pending([]);
  for (let i = 0; rows.length && i < 3; i++) {
    const body = JSON.stringify(rows);
    const stamp = String(Date.now());
    const signature = createHmac("sha256", Buffer.from(secret, "hex")).update(stamp + "." + body).digest("hex");
    const response = await fetch(url, {
      method: "POST", redirect: "error", body, signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/json", "X-Portal-Timestamp": stamp, "X-Portal-Signature": signature },
    });
    const revisions = rows.map(row => row.revision);
    if (!response.ok || (await response.json()).received !== revisions.join(","))
      throw Error("O portal não confirmou o recebimento");
    rows = await pending(revisions);
  }
}

export function schedulePortalDelivery() {
  if (!process.env.NARRATORS_WEBHOOK_URL) return;
  after(async () => {
    try {
      await deliverPortalRecords();
    } catch {
      console.warn("Entrega ao portal pendente. O agendador tentará novamente.");
    }
  });
}
