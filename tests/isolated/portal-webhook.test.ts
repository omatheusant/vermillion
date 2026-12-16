import { createHmac } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/webhooks/portal/route";
import { deliverPortalRecords } from "@/lib/portal-delivery";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));
vi.mock("server-only", () => ({}));
const secret = "ab".repeat(32);
const pc = "12345678-1234-4123-8123-123456789012";
const change = {
  op: "status", pc, account: pc, score: -2, revision: "12",
  actor: { id: "vermillion-owner", name: "Chel" }, reason: "Decisão",
};
function signed(command: object, timestamp = Date.now(), key = secret) {
  const body = JSON.stringify(command);
  const sign = createHmac("sha256", Buffer.from(key, "hex")).update(timestamp + "." + body).digest("hex");
  return new Request("https://players.test/api/webhooks/portal", {
    method: "POST", body, headers: { "x-portal-timestamp": String(timestamp), "x-portal-signature": sign },
  });
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("bloqueia assinaturas falsas, expiradas e operações inválidas", async () => {
  vi.stubEnv("PORTAL_WEBHOOK_SECRET", "");
  expect((await POST(signed(change))).status).toBe(503);
  vi.stubEnv("PORTAL_WEBHOOK_SECRET", secret);
  expect((await POST(signed(change, Date.now(), "cd".repeat(32)))).status).toBe(401);
  expect((await POST(signed(change, Date.now() - 90_000))).status).toBe(401);
  for (const diff of [{ score: 6 }, { revision: 2 }, { reason: " " }, { op: "arbitrary" }])
    expect((await POST(signed({ ...change, ...diff }))).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});

it("aceita comandos assinados e sinaliza conflitos sem expor erros internos", async () => {
  vi.stubEnv("PORTAL_WEBHOOK_SECRET", secret);
  rpc.mockResolvedValueOnce({ data: [] }).mockResolvedValueOnce({ error: { code: "PT409" } });
  expect(await (await POST(signed({ op: "characters" }))).json()).toEqual([]);
  expect((await POST(signed(change))).status).toBe(409);
  const { op, ...p } = change;
  expect(rpc).toHaveBeenLastCalledWith("vm_portal", { op, p });
});

it("retém o lote após falha e confirma somente as revisões entregues", async () => {
  vi.stubEnv("NARRATORS_WEBHOOK_URL", "https://narrators.test/api/webhooks/portal");
  vi.stubEnv("NARRATORS_WEBHOOK_SECRET", secret);
  const batch = { data: [{ source: pc, revision: "3", name: "Bea" }] };
  rpc.mockResolvedValueOnce(batch).mockResolvedValueOnce(batch).mockResolvedValueOnce({ data: [] });
  const send = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ received: "3" }));
  vi.stubGlobal("fetch", send);
  await expect(deliverPortalRecords()).rejects.toThrow();
  expect(rpc).toHaveBeenCalledTimes(1);
  await deliverPortalRecords();
  expect(rpc).toHaveBeenLastCalledWith("portal_delivery", { acknowledged: ["3"] });
  expect(JSON.parse(send.mock.calls[1][1].body)).toEqual(batch.data);
});
