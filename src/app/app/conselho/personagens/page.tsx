import { AllCharactersPanel } from "@/components/vermillion/all-characters-panel";
import { requireCouncilStaff, getAllCharacters } from "@/lib/council";

export default async function ConselhoPersonagensPage() {
  const { supabase, chronicle } = await requireCouncilStaff();
  const characters = await getAllCharacters(supabase, chronicle.id);

  return (
    <div>
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Personagens</h1>
      <p className="mt-2 text-sm text-ink-muted">Todos os personagens da crônica, em qualquer status — {characters.length} ao todo.</p>
      <div className="mt-6">
        <AllCharactersPanel characters={characters} />
      </div>
    </div>
  );
}
