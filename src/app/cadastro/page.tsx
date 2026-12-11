import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AuthScene } from "@/components/vermillion/auth-scene";
import { CadastroForm } from "@/components/vermillion/auth/cadastro-form";

export default function CadastroPage() {
  return (
    <GothicShell bare>
      <AuthScene title="Seu nome na eternidade.">
        <CadastroForm />
      </AuthScene>
    </GothicShell>
  );
}
