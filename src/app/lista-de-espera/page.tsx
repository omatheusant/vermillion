import { GothicShell } from "@/components/vermillion/gothic-shell";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { LoreDivider } from "@/components/vermillion/lore-divider";
import { WaitlistForm } from "@/components/vermillion/waitlist-form";

const NAV_ITEMS = [
  { label: "O Códice", href: "/codice" },
  { label: "Os Condenados", href: "/personagens" },
];

export default function ListaDeEsperaPage() {
  return (
    <GothicShell navItems={NAV_ITEMS}>
      <div className="mx-auto max-w-md px-6 py-16">
        <p className="text-center font-badge text-xs uppercase tracking-[0.2em] text-ink-muted">
          A crônica abre em janeiro
        </p>
        <h1 className="mt-3 text-center font-display text-3xl text-foreground">Entre na lista de espera.</h1>
        <p className="mt-4 text-center text-sm text-ink-muted">
          O servidor do Discord onde Vermillion é jogada ainda está fechado. Deixe seu email e seu usuário do
          Discord abaixo — vamos te avisar e enviar o convite assim que a crônica abrir.
        </p>
        <LoreDivider className="my-8" />
        <VelvetCard>
          <WaitlistForm />
        </VelvetCard>
      </div>
    </GothicShell>
  );
}
