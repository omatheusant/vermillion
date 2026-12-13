import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import "./wiki.css";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { CodexTabs } from "@/components/vermillion/codex-tabs";

/** O Códice é a wiki da crônica: uma página, várias abas. */
export default function CodexLayout({ children }: { children: React.ReactNode }) {
  return (
    <GothicShell>
      <AltarAtmosphere />
      <div className="codex-wiki mx-auto max-w-6xl px-4 sm:px-6">
        <header className="max-w-2xl mx-auto text-center pt-12 pb-6">
          <h1 className="title-display text-5xl md:text-6xl">O Códice</h1>
          <p className="mt-4 text-pretty text-base text-ink-muted">
            Tudo o que se sabe da noite londrina de Vermillion: os clãs, os condenados que já se revelaram e a cidade
            onde todos tentam sobreviver.
          </p>
        </header>
        <div data-divider aria-hidden className="mb-4" />
        <CodexTabs />
        <div className="pt-8 pb-24">{children}</div>
      </div>
    </GothicShell>
  );
}
