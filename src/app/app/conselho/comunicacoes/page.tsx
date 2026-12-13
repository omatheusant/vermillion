import { Mailbox } from "../../mensagens/mailbox";
export default async function Page({ searchParams }: { searchParams: Promise<{ thread?: string }> }) {
  return (
    <section className="stack council-tool">
      <h2>Comunicações narrativas</h2>
      <Mailbox thread={(await searchParams).thread} />
    </section>
  );
}
