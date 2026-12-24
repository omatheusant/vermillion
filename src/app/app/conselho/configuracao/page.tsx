import { redirect } from "next/navigation";
import { admin } from "@/lib/night-server";

export default async function ArchiveRedirect() {
  await admin();
  redirect("https://vermillion-acervo-teste.sabledesu.workers.dev/?codice=settings");
}
