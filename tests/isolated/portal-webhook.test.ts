import { createHmac } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/webhooks/portal/route";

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

it("aceita só campos públicos do catálogo e rejeita caminhos de imagem do cliente", async () => {
  vi.stubEnv("PORTAL_WEBHOOK_SECRET", secret);
  const item = { id: change.pc, name: "Soho", slug: "soho", category: "ruas", facts: [],
    status: "draft", area: null, type_label: null, summary: null, quote: null, sort_order: 0 };
  const p = { kind: "locations", revision: null, item };
  for (const extra of [{ notes: "privado" }, { cover_path: "externo" }, { status: "other" }]) {
    expect((await POST(signed({ op: "saveCatalog", ...p, item: { ...item, ...extra } }))).status).toBe(400);
  }
  rpc.mockResolvedValueOnce({data:{ok:true}});
  expect((await POST(signed({ op: "saveCatalog", ...p }))).status).toBe(200);
  expect(rpc).toHaveBeenLastCalledWith("vm_catalog", {op:"saveCatalog",p});
});

it("valida o NPC, a revisão e o intervalo de afinidade", async () => {
  vi.stubEnv("PORTAL_WEBHOOK_SECRET", secret);
  const affinity = { ...change, op: "affinity", target: pc, revision: null, score: 0 };
  for (const extra of [{score:6},{score:0.5},{target:"inválido"},{revision:"1"},{reason:" "}])
    expect((await POST(signed({...affinity,...extra}))).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
  for (const score of [0,null]) {
    rpc.mockResolvedValueOnce({ data:{ok:true} });
    expect((await POST(signed({...affinity,score}))).status).toBe(200);
  }
});

it("restringe as configurações e a restauração ao contrato do Acervo", async () => {
  vi.stubEnv("PORTAL_WEBHOOK_SECRET", secret);
  const item = { tenets:"", clans_enabled:null, sects_enabled:["independent","anarch"],
    sabbat_players:false, ancilla_creation:false, allow_life_boon:false,
    starting_budget:{merits:7,flaws:2,humanity:7} };
  const command = {op:"saveCatalog",kind:"settings",revision:"42",item};
  const restore = {op:"catalogImage",kind:"npcs",slot:"portrait",id:pc,revision:"12",jpeg:null,version:"1",editor:"Chel"};
  for (const invalid of [{...command,item:{...item,admin:true}}, {...command,revision:null},
    {...restore,path:"external"}, {...restore,version:"-1"}]) {
    expect((await POST(signed(invalid))).status).toBe(400);
  }
  expect(rpc).not.toHaveBeenCalled();
  rpc.mockResolvedValueOnce({ data:{ok:true} });
  expect((await POST(signed(command))).status).toBe(200);
  expect(rpc).toHaveBeenCalledWith("vm_catalog",{op:"saveCatalog",p:{kind:"settings",revision:"42",item}});
});
