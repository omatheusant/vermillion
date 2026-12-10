import { LibraryAdmin } from "@/components/vermillion/library-admin";
import { requireCouncilStaff } from "@/lib/council";
import { listLibraryDocuments } from "@/lib/library";

export default async function ConselhoAcervoPage() {
  const { supabase } = await requireCouncilStaff();
  const documents = await listLibraryDocuments(supabase);

  return <LibraryAdmin documents={documents} />;
}
