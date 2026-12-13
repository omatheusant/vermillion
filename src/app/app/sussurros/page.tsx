import { withWhisperPreview } from "@/lib/night-preview";
import { queryNight } from "@/lib/night-server";
import { NightPage, Unavailable } from "@/components/vermillion/night-shell";
import { WhisperList } from "./list";
import type { Whisper } from "@/lib/night";
export default async function Page({ searchParams }: { searchParams: Promise<{ ler?: string }> }) {
  const rows = withWhisperPreview(await queryNight<Whisper[]>("whispers", "history"));
  return (
    <NightPage title="Sussurros de Londres">
      {rows ? <WhisperList rows={rows} openId={(await searchParams).ler} /> : <Unavailable />}
    </NightPage>
  );
}
