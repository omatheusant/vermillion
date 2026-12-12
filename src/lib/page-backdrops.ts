/**
 * Plano de fundo de cada página (arquivos em `public/backgrounds/`).
 *
 * Cada rota resolve para uma lista de camadas, da mais específica para a
 * mais geral: se o arquivo específico ainda não existir, a próxima camada
 * aparece por baixo (ex.: `conselho-fila` → `conselho` → `geral`). Nada
 * quebra enquanto as artes não forem geradas — sem nenhuma, fica o fundo
 * escuro padrão.
 *
 * `tone`: "showcase" para vitrine (véu mais leve) e "work" para telas de
 * trabalho, onde a leitura vem primeiro (véu mais denso).
 */
export interface PageBackdrop {
  layers: string[];
  tone: "showcase" | "work";
}

const CONSELHO_SUBPAGES = [
  "fila",
  "personagens",
  "jogadores",
  "lista-de-espera",
  "acervo",
  "narracoes",
  "bots",
  "darkgram",
  "npcs",
  "atividade",
  "configuracao",
] as const;

const ROUTES: [RegExp, string[], PageBackdrop["tone"]][] = [
  [/^\/codice\/condenados\/[^/]+/, ["dossie", "condenados", "codice"], "showcase"],
  [/^\/codice\/condenados\/?$/, ["condenados", "codice"], "showcase"],
  [/^\/codice\/npcs/, ["npcs", "codice"], "showcase"],
  [/^\/codice\/londres/, ["londres", "codice"], "showcase"],
  [/^\/codice/, ["codice"], "showcase"],
  [/^\/u\//, ["perfil"], "showcase"],
  [/^\/(entrar|cadastro|recuperar-senha|redefinir-senha)/, ["entrada"], "showcase"],
  [/^\/lista-de-espera/, ["lista-de-espera", "entrada"], "showcase"],
  [/^\/app\/?$/, ["inicio"], "work"],
  [/^\/app\/personagens\/novo/, ["abraco"], "work"],
  [/^\/app\/personagens\/[^/]+\/editar/, ["abraco"], "work"],
  [/^\/app\/personagens\/[^/]+/, ["ficha"], "work"],
  [/^\/app\/personagens\/?$/, ["grimorio"], "work"],
  [/^\/app\/acervo/, ["acervo"], "work"],
  [/^\/app\/darkgram/, ["darkgram"], "work"],
];

export function resolveBackdrop(pathname: string): PageBackdrop | null {
  if (pathname === "/") return null; // a landing tem fundos próprios por seção

  if (pathname.startsWith("/app/conselho")) {
    const sub = pathname.split("/")[3];
    const specific = (CONSELHO_SUBPAGES as readonly string[]).includes(sub)
      ? `conselho-${sub}`
      : sub
        ? "conselho-revisao" // /app/conselho/[characterId]
        : null;
    return { layers: [...(specific ? [specific] : []), "conselho", "geral"], tone: "work" };
  }

  for (const [pattern, layers, tone] of ROUTES) {
    if (pattern.test(pathname)) return { layers: [...layers, "geral"], tone };
  }
  return { layers: ["geral"], tone: "showcase" };
}

export const backdropUrl = (name: string) => `/backgrounds/${name}.webp`;
