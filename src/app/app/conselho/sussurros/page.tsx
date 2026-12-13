import { admin, queryNight } from "@/lib/night-server";
import type { Whisper } from "@/lib/night";
import { Unavailable } from "@/components/vermillion/night-shell";
import { WhisperList } from "../../sussurros/list";
export default async function Page() {
  await admin();
  const rows = await queryNight<Whisper[]>("whispers", "manage");
  return (
    <section className="council-tool stack">
      <h2>Sussurros de Londres</h2>
      {rows ? <WhisperList manage rows={rows} /> : <Unavailable />}
    </section>
  );
}
