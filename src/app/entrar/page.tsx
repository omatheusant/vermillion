import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AuthScene } from "@/components/vermillion/auth-scene";
import { EntrarForm } from "@/components/vermillion/auth/entrar-form";

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ redirecionar_para?: string; erro?: string }>;
}) {
  const { redirecionar_para, erro } = await searchParams;

  return (
    <GothicShell dashboard>
      <AuthScene account title="Entre na noite." intro="Seu grimório, sua ficha e o Conselho esperam do outro lado.">
        {erro === "link_invalido" ? (
          <p
            role="alert"
            className="mb-6 rounded-sm border border-accent-crimson-bright/40 bg-accent-crimson-deep/10 px-4 py-3 text-sm text-accent-crimson-bright"
          >
            O link usado é inválido ou expirou. Solicite um novo.
          </p>
        ) : null}
        <EntrarForm redirecionarPara={redirecionar_para} />
      </AuthScene>
    </GothicShell>
  );
}
