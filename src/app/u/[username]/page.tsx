import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { PageHeader } from "@/components/vermillion/page-header";
import { DossierCard } from "@/components/vermillion/dossier-card";
import { LINEAGE_LABELS } from "@/lib/v5-labels";
import { getPublicProfile } from "@/lib/public-gallery";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const result = await getPublicProfile(username);
  if (!result) return { title: "Perfil não encontrado" };
  return { title: `@${result.profile.username}` };
}

/**
 * Perfil público — só apelido, avatar, bio e personagens já
 * publicados. Nunca email, IDs internos ou qualquer dado privado
 * (master doc §"Perfil `/u/[username]`").
 */
export default async function PerfilPublicoPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const result = await getPublicProfile(username);
  if (!result) notFound();

  const { profile, characters } = result;

  return (
    <GothicShell splatter>
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 md:pt-24">
        <PageHeader
          title={profile.display_name || `@${profile.username}`}
          description={
            <>
              {profile.display_name ? <p className="text-sm text-ink-muted">@{profile.username}</p> : null}
              {profile.bio ? <p className="mt-3">{profile.bio}</p> : null}
            </>
          }
        />

        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl text-foreground">Personagens publicados</h2>
          <span className="text-xs text-ink-muted tabular">{characters.length}</span>
        </div>
        {characters.length === 0 ? (
          <p className="mt-6 rounded-sm border border-dashed border-border/70 px-6 py-12 text-center text-sm text-ink-muted">
            Nenhum personagem público ainda.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {characters.map((character) => (
              <DossierCard
                key={character.id}
                href={`/personagens/${character.slug}`}
                name={character.name}
                concept={character.concept}
                lineage={character.lineage === "clan" ? character.clanName : LINEAGE_LABELS[character.lineage]}
              />
            ))}
          </div>
        )}
      </div>
    </GothicShell>
  );
}
