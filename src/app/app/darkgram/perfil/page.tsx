import { Network } from "@/components/darkgram/network";
import { getNetwork } from "@/lib/darkgram";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/darkgram/profile-form";
import { StaffProfilePicker } from "@/components/darkgram/staff-profile-picker";
import { NpcCountsForm } from "@/components/darkgram/npc-counts-form";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { getDarkgramContext, getStaffProfileOptions, getProfileCounts } from "@/lib/darkgram";

export const metadata = { title: "Perfis" };

/**
 * Criar e editar perfis. Jogador: o perfil do personagem aprovado.
 * Narrador: também os perfis de NPC.
 */
export default async function DarkgramPerfilPage({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const { editar } = await searchParams;
  const editing = editar ? ctx.actable.find((p) => p.id === editar) : undefined;
  const { npcs, locations } = await getStaffProfileOptions(ctx);

  if (editing) {
    const [network, counts, music] = await Promise.all([
      editing.id === ctx.active?.id ? getNetwork(ctx) : null,
      ctx.isStaff && editing.kind !== "character" ? getProfileCounts(ctx, editing.id) : null,
      ctx.supabase.from("social_profiles").select("spotify_track_id").eq("id", editing.id).single().throwOnError(),
    ]);
    return (
      <div className="mx-auto max-w-lg">
        <h1 className="font-display text-3xl text-foreground">Editar perfil</h1>
        <div className="mt-6 rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm md:p-6">
          <ProfileForm key={editing.id} mode={{ kind: "edit", profile: editing, trackId: music.data.spotify_track_id }} />
        </div>
        {network ? (
          <Network key={network.friends.join()} profile={editing} network={network} />
        ) : (
          <p>Selecione este perfil no menu para gerenciar privacidade e seguidores.</p>
        )}
        {counts ? (
          <section
            aria-labelledby="numeros-npc"
            className="mt-6 rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm md:p-6"
          >
            <h2 id="numeros-npc" className="font-display text-xl text-foreground">
              Números do perfil
            </h2>
            <p className="mt-1 mb-5 text-sm text-ink-muted">
              Perfis da equipe podem ter números de cenário para dar vida ao Darkgram. Só a staff vê e ajusta isto.
            </p>
            <NpcCountsForm profileId={editing.id} {...counts} />
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <section aria-labelledby="meus-perfis">
        <h1 id="meus-perfis" className="font-display text-3xl text-foreground">
          Perfis no Darkgram
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Cada personagem aprovado tem um perfil. Quem posta é o personagem, não você.
        </p>

        {ctx.actable.filter((p) => p.kind === "character").length > 0 ? (
          <ul className="mt-6 space-y-3">
            {ctx.actable
              .filter((p) => p.kind === "character")
              .map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-sm border border-border/70 bg-card/85 px-4 py-3">
                  <DarkgramAvatar profile={p} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-foreground">{p.displayName}</span>
                    <span className="block truncate text-xs text-ink-muted">@{p.handle}</span>
                  </span>
                  <Link href={`/app/darkgram/perfil?editar=${p.id}`} className="link-gilded text-sm text-ink-muted">
                    Editar
                  </Link>
                </li>
              ))}
          </ul>
        ) : null}

        {ctx.pendingCharacters.map((c) => (
          <div key={c.id} className="mt-6 rounded-sm border border-ornament-gold/40 bg-card/85 p-5 backdrop-blur-sm md:p-6">
            <h2 className="font-display text-2xl text-foreground">Criar o perfil de {c.name}</h2>
            <div className="mt-5">
              <ProfileForm mode={{ kind: "create", characterId: c.id, defaultName: c.name }} />
            </div>
          </div>
        ))}

        {ctx.actable.filter((p) => p.kind === "character").length === 0 && ctx.pendingCharacters.length === 0 ? (
          <p className="mt-6 rounded-sm border border-dashed border-border/70 px-5 py-8 text-center text-sm text-ink-muted">
            Você ainda não tem personagem aprovado. Assim que o Conselho aprovar, o perfil dele é criado aqui.
          </p>
        ) : null}
      </section>

      {ctx.isStaff ? (
        <section aria-labelledby="perfis-npc" className="border-t border-border/60 pt-10">
          <h2 id="perfis-npc" className="font-display text-2xl text-foreground">
            NPCs, estabelecimentos e outros
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Para publicar, escolha a conta em “Postando como…”. Sem avatar próprio, o perfil usa o retrato do NPC ou a capa publicada do estabelecimento.
          </p>

          {ctx.actable.filter((p) => p.kind !== "character").length > 0 ? (
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {ctx.actable
                .filter((p) => p.kind !== "character")
                .map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-sm border border-border/70 bg-card/85 px-3 py-2.5">
                    <DarkgramAvatar profile={p} size="sm" />
                    <Link href={`/app/darkgram/u/${p.handle}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{p.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">@{p.handle}</span>
                    </Link>
                    <Link href={`/app/darkgram/perfil?editar=${p.id}`} className="text-xs text-ink-muted hover:text-foreground">
                      Editar
                    </Link>
                  </li>
                ))}
            </ul>
          ) : null}

          <div className="mt-6 rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm md:p-6">
            <StaffProfilePicker kind="npc" options={npcs} />
            <div className="mt-6">
              <StaffProfilePicker kind="location" options={locations} />
            </div>
            <details className="mt-6 border-t border-border/60 pt-5">
              <summary className="cursor-pointer text-foreground">Outros</summary>
              <p className="my-4 text-sm text-ink-muted">Crie um perfil para uma banda, coletivo ou organização sem vínculo com o Códice.</p>
              <ProfileForm mode={{ kind: "create", other: true, defaultName: "" }} submitLabel="Criar perfil" />
            </details>
          </div>
        </section>
      ) : null}
    </div>
  );
}
