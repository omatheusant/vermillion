import { Cinzel } from "next/font/google";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import "./wiki.css";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { CodexTabs } from "@/components/vermillion/codex-tabs";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--npc-title" });

function CodexHeader() {
  return (
    <div className={`codex-heading vt-persist-codex mx-auto max-w-6xl px-4 sm:px-6 ${cinzel.variable}`}>
      <header className="max-w-2xl mx-auto text-center">
        <h1>O Códice</h1>
        <p className="text-pretty">
          Tudo o que se sabe da noite londrina de Vermillion: os clãs, os condenados que já se revelaram e a cidade
          onde todos tentam sobreviver.
        </p>
      </header>
      <CodexTabs />
    </div>
  );
}

/** O Códice é a wiki da crônica: uma página, várias abas. */
export default function CodexLayout({ children }: { children: React.ReactNode }) {
  return (
    <GothicShell>
      <AltarAtmosphere />
      <CodexHeader />
      <div className={`codex-wiki mx-auto max-w-6xl px-4 sm:px-6 ${cinzel.variable}`}>
        <div className="pt-8 pb-24">{children}</div>
      </div>
    </GothicShell>
  );
}
