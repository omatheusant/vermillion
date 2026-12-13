import { requireCouncilStaff } from "@/lib/council";
import { CLAN_FOLDER, clanPortraitUrl, portraitVersions } from "@/lib/clan-portraits";
import { NPC_BUCKET } from "@/lib/npc-groups";
import { ClanPortraitEditor } from "./editor";

export default async function CouncilClansPage() {
  const { supabase } = await requireCouncilStaff();
  const [clans, portraits] = await Promise.all([
    supabase.from("reference_clans").select("id, name").order("name"),
    supabase.storage.from(NPC_BUCKET).list(CLAN_FOLDER),
  ]);
  const files = portraitVersions(portraits.data ?? []);

  return (
    <div>
      <h1 className="font-display text-4xl">Clãs</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Os retratos ficam visíveis no Códice público. Sem foto, a moldura mostra a inicial do clã.
      </p>
      {clans.error || portraits.error || !clans.data?.length ? (
        <p role="alert" className="mt-6">Não foi possível carregar os clãs e retratos. Atualize a página.</p>
      ) : (
        <ul className="mt-6 grid gap-3 lg:grid-cols-2">
          {clans.data.map(({ id, name }) => {
            const version = files[id];
            return (
              <li key={id}>
                <ClanPortraitEditor id={id} name={name} src={version ? clanPortraitUrl(id, version) : null} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
