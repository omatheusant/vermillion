import { GothicShell } from "@/components/vermillion/gothic-shell";
import { CodexTabs } from "@/components/vermillion/codex-tabs";

/** O Códice é a wiki da crônica: uma página, várias abas. */
export default function CodexLayout({ children }: { children: React.ReactNode }) {
  return (
    <GothicShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <header className="max-w-2xl pt-20 pb-10 md:pt-28">
          <h1 className="title-display text-5xl md:text-6xl">O Códice</h1>
          <p className="mt-5 text-pretty text-lg text-ink-muted">
            Tudo o que se sabe da noite londrina de Vermillion: os clãs, os condenados que já se revelaram e a cidade
            onde todos tentam sobreviver.
          </p>
        </header>
        <CodexTabs />
        <div className="pt-12 pb-24 md:pt-16">{children}</div>
      </div>
    </GothicShell>
  );
}
