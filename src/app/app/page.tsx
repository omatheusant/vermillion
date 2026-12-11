import Link from "next/link";
import { APP_NAV, DISCORD_INVITE_URL } from "@/lib/site-nav";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { PageHeader } from "@/components/vermillion/page-header";
import { CharacterRoster } from "@/components/vermillion/character-roster";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { AvatarUploader } from "@/components/vermillion/avatar-uploader";
import { listMyCharacters } from "@/lib/characters";
import { getMyAvatarSignedUrl } from "@/lib/profile";

export default async function DashboardPage() {
  const [characters, avatarUrl] = await Promise.all([listMyCharacters(), getMyAvatarSignedUrl()]);
  const remainingSlots = Math.max(0, 1 - characters.length);
  const inReview = characters.filter((c) => c.status === "submitted").length;

  const ledger = [
    { label: "Vaga para personagem", value: `${remainingSlots}`, suffix: "de 1" },
    { label: "Em avaliação no Conselho", value: `${inReview}`, suffix: inReview === 1 ? "ficha" : "fichas" },
  ];

  return (
    <GothicShell navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 md:pt-24">
        <PageHeader
          eyebrow="Bem-vindo de volta"
          title="A noite continua onde você parou."
          actions={<AvatarUploader currentUrl={avatarUrl} />}
        />

        <div className="grid gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 md:grid-cols-[1fr_1fr_1.4fr]">
          {ledger.map((item) => (
            <div key={item.label} className="bg-background p-6 md:p-8">
              <p className="text-sm text-ink-muted">{item.label}</p>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-6xl leading-none text-foreground tabular">{item.value}</span>
                <span className="text-sm text-ink-muted">{item.suffix}</span>
              </p>
            </div>
          ))}
          <div className="bg-surface-ebony/60 p-6 md:p-8">
            <p className="text-sm text-ink-muted">Novidades da crônica</p>
            <p className="mt-3 font-display text-xl leading-snug text-foreground/90">
              Nenhum anúncio novo do Conselho no momento.
            </p>
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noreferrer"
              className="link-gilded mt-4 inline-block text-sm text-ink-muted"
            >
              Acompanhar no Discord
            </a>
          </div>
        </div>

        <section className="mt-20">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-3xl text-foreground">Seus personagens</h2>
            <Link href="/app/personagens" className="link-gilded text-sm text-ink-muted">
              Abrir Meu Grimório
            </Link>
          </div>
          <div className="mt-8">
            <CharacterRoster characters={characters} />
          </div>
        </section>
      </div>
    </GothicShell>
  );
}
