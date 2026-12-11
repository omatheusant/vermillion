import { describe, expect, it } from "vitest";
import {
  DEFAULT_PANEL_EMBED,
  INITIAL_SELECTION,
  panelEmbedFromSettings,
  renderPanelMessage,
  NO_NPC_VALUE,
  applySelection,
  buildTranscript,
  channelNameFor,
  paginate,
  parseCustomId,
  readModalValue,
  renderReasonModal,
  renderSelectionMessage,
  renderTicketMessage,
  selectionCustomId,
  type CatalogItem,
} from "./narration-ui";
import { verifyDiscordSignature } from "./verify";
import type { MessageComponent } from "./types";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const catalog = (count: number, offset = 0): CatalogItem[] =>
  Array.from({ length: count }, (_, i) => ({ id: uuid(offset + i + 1), name: `Item ${i + 1}`, description: null }));

function allComponents(rows: MessageComponent[] | undefined): MessageComponent[] {
  return (rows ?? []).flatMap((row) => row.components ?? []);
}

describe("custom_id da seleção", () => {
  it("faz ida e volta preservando o estado e cabe no limite de 100 caracteres", () => {
    const state = { npcPage: 1, scenePage: 0, npcId: uuid(1), sceneId: uuid(2) };
    const id = selectionCustomId("scene+", state);
    expect(id.length).toBeLessThanOrEqual(100);
    expect(parseCustomId(id)).toEqual({ kind: "selection", action: "scene+", state });
  });

  it("representa 'sem NPC' e 'sem cenário'", () => {
    expect(parseCustomId(selectionCustomId("go", INITIAL_SELECTION))).toEqual({
      kind: "selection",
      action: "go",
      state: INITIAL_SELECTION,
    });
  });

  it("rejeita ids adulterados", () => {
    expect(parseCustomId("sel:go:0:0:drop table:-").kind).toBe("unknown");
    expect(parseCustomId("tk:claim:abc").kind).toBe("unknown");
    expect(parseCustomId("mod:-:-").kind).toBe("unknown");
  });

  it("reconhece botões de ticket e o modal", () => {
    expect(parseCustomId(`tk:claim:${uuid(9)}`)).toEqual({ kind: "claim", ticketId: uuid(9) });
    expect(parseCustomId(`tk:closeok:${uuid(9)}`)).toEqual({ kind: "close-confirm", ticketId: uuid(9) });
    expect(parseCustomId(renderReasonModal(null, uuid(3)).custom_id)).toEqual({
      kind: "modal",
      npcId: null,
      sceneId: uuid(3),
    });
  });
});

describe("applySelection", () => {
  it("escolher 'sem NPC' zera o NPC e páginas nunca ficam negativas", () => {
    const withNpc = applySelection(INITIAL_SELECTION, "npc", uuid(1));
    expect(withNpc.npcId).toBe(uuid(1));
    expect(applySelection(withNpc, "npc", NO_NPC_VALUE).npcId).toBeNull();
    expect(applySelection(INITIAL_SELECTION, "npc-").npcPage).toBe(0);
  });
});

describe("renderSelectionMessage", () => {
  it("pagina os 37 NPCs (+ opção solo) em menus de no máximo 25 opções", () => {
    const npcs = catalog(37);
    const scenes = catalog(24, 100);
    const first = allComponents(renderSelectionMessage(INITIAL_SELECTION, npcs, scenes).components);
    const npcSelect = first.find((c) => c.custom_id?.startsWith("sel:npc:"))!;
    expect(npcSelect.options).toHaveLength(25);
    expect(npcSelect.options![0].value).toBe(NO_NPC_VALUE);

    const second = allComponents(
      renderSelectionMessage({ ...INITIAL_SELECTION, npcPage: 1 }, npcs, scenes).components,
    );
    expect(second.find((c) => c.custom_id?.startsWith("sel:npc:"))!.options).toHaveLength(13);
    // 24 cenários cabem numa página: sem botões de paginação de cenário.
    expect(second.some((c) => c.custom_id?.startsWith("sel:scene+:"))).toBe(false);
  });

  it("só libera Continuar depois de escolher um cenário", () => {
    const scenes = catalog(3, 100);
    const go = (state = INITIAL_SELECTION) =>
      allComponents(renderSelectionMessage(state, [], scenes).components).find((c) => c.custom_id?.startsWith("sel:go:"))!;
    expect(go().disabled).toBe(true);
    expect(go({ ...INITIAL_SELECTION, sceneId: scenes[0].id }).disabled).toBe(false);
  });

  it("nunca passa de 5 linhas de componentes", () => {
    const rows = renderSelectionMessage(INITIAL_SELECTION, catalog(60), catalog(60, 100)).components!;
    expect(rows.length).toBeLessThanOrEqual(5);
  });
});

describe("ticket", () => {
  const ticket = {
    id: uuid(5),
    discord_user_id: "111",
    npc_name: null,
    scene_name: "Chinatown",
    reason: "Investigar o mercado noturno",
    status: "open" as const,
    claimed_by_discord_id: null,
  };

  it("marca @Narradores e o jogador só na abertura", () => {
    const opened = renderTicketMessage(ticket, ["999", "888"], true);
    expect(opened.content).toBe("<@&999> · <@&888> · <@111>");
    expect(opened.allowed_mentions).toEqual({ roles: ["999", "888"], users: ["111"] });
    expect(renderTicketMessage(ticket, ["999"], false).content).toBeUndefined();
  });

  it("desativa Assumir depois de assumido", () => {
    const claimed = renderTicketMessage({ ...ticket, status: "claimed", claimed_by_discord_id: "222" }, ["999"], false);
    const claim = allComponents(claimed.components).find((c) => c.custom_id?.startsWith("tk:claim"))!;
    expect(claim.disabled).toBe(true);
  });

  it("monta o nome do canal no formato narração-usuário", () => {
    expect(channelNameFor("Lady.Carmilla")).toBe("narração-lady-carmilla");
    expect(channelNameFor("___")).toBe("narração-___");
    expect(channelNameFor("!!!")).toBe("narração-jogador");
  });

  it("gera histórico com cabeçalho, mensagens e anexos", () => {
    const text = buildTranscript(
      {
        ...ticket,
        discord_username: "carmilla",
        created_at: "2026-12-11T20:00:00Z",
        claimed_by_username: "vlad",
        claimed_at: "2026-12-11T20:05:00Z",
      },
      [
        {
          id: "1",
          content: "Boa noite.\nSegunda linha",
          timestamp: "2026-12-11T20:06:00Z",
          author: { id: "222", username: "vlad", global_name: "Lord Vlad" },
          attachments: [{ filename: "mapa.png", url: "https://cdn/x" }],
        },
      ],
      "vlad",
      "2026-12-11T22:00:00Z",
    );
    expect(text).toContain("Cenário:       Chinatown");
    expect(text).toContain("Sem NPC (narração solo)");
    expect(text).toContain("[11/12/2026, 17:06] Lord Vlad (@vlad):");
    expect(text).toContain("    Segunda linha");
    expect(text).toContain("[anexo] mapa.png");
  });
});

describe("embed do painel", () => {
  it("usa o texto padrão quando nada foi salvo e respeita o texto personalizado", () => {
    expect(panelEmbedFromSettings(null)).toEqual(DEFAULT_PANEL_EMBED);
    const custom = panelEmbedFromSettings({
      panel_embed_title: "Peça sua cena",
      panel_embed_description: "Texto livre",
      panel_embed_color: "#112233",
      panel_embed_footer: "",
      panel_button_label: "Pedir",
    });
    const message = renderPanelMessage(custom);
    expect(message.embeds?.[0]).toEqual({ title: "Peça sua cena", description: "Texto livre", color: 0x112233 });
    expect(allComponents(message.components)[0].label).toBe("Pedir");
  });
});

describe("readModalValue", () => {
  it("lê o campo no formato ActionRow e no formato Label", () => {
    expect(readModalValue([{ type: 1, components: [{ type: 4, custom_id: "reason", value: "a" }] }], "reason")).toBe("a");
    expect(readModalValue([{ type: 18, component: { type: 4, custom_id: "reason", value: "b" } }], "reason")).toBe("b");
    expect(readModalValue([], "reason")).toBeNull();
  });
});

describe("paginate", () => {
  it("prende a página dentro do intervalo", () => {
    expect(paginate([1, 2, 3], 9, 2)).toEqual({ items: [3], page: 1, pageCount: 2 });
  });
});

describe("verifyDiscordSignature", () => {
  it("aceita assinatura válida e rejeita corpo adulterado", async () => {
    const keys = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const publicHex = Buffer.from(await crypto.subtle.exportKey("raw", keys.publicKey)).toString("hex");
    const timestamp = "1700000000";
    const body = JSON.stringify({ type: 1 });
    const signature = Buffer.from(
      await crypto.subtle.sign({ name: "Ed25519" }, keys.privateKey, new TextEncoder().encode(timestamp + body)),
    ).toString("hex");

    expect(await verifyDiscordSignature(body, signature, timestamp, publicHex)).toBe(true);
    expect(await verifyDiscordSignature(`${body} `, signature, timestamp, publicHex)).toBe(false);
    expect(await verifyDiscordSignature(body, null, timestamp, publicHex)).toBe(false);
    expect(await verifyDiscordSignature(body, "zz", timestamp, publicHex)).toBe(false);
  });
});
