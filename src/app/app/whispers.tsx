import Link from "next/link";
import { queryNight } from "@/lib/night-server";
import type { Whisper } from "@/lib/night";
export async function Whispers() {
  const rows = await queryNight<Whisper[]>("whispers", "recent");
  return (
    <aside className="whispers" aria-label="Sussurros de Londres">
      <h2>Sussurros de Londres</h2>
      {rows?.map((row) => (
        <article key={row.id} className="ruled">
          <small>
            {row.category}
            {["Rumor", "Fofoca"].includes(row.category) ? " · não confirmado" : ""}
          </small>
          <h3 className="narrative">
            <Link href={"/app/sussurros?ler=" + row.id}>{row.title}</Link>
          </h3>
          <p>{row.summary}</p>
        </article>
      ))}
      {!rows?.length && (
        <p className="muted my-4">{rows ? "Nenhum sussurro publicado." : "Boletim indisponível."}</p>
      )}
      <Link className="link-gilded inline-block mt-4" href="/app/sussurros">
        Todos os sussurros →
      </Link>
    </aside>
  );
}
