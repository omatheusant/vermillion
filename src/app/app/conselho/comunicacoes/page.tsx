import { Mailbox } from "../../mensagens/mailbox";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string; folder?: string }>;
}) {
  const { thread, folder } = await searchParams;
  return (
    <section className="stack council-tool">
      <h2>Comunicações narrativas</h2>
      <Mailbox thread={thread} folder={folder} />
    </section>
  );
}
