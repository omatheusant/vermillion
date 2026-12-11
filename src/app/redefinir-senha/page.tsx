import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AuthScene } from "@/components/vermillion/auth-scene";
import { RedefinirSenhaForm } from "@/components/vermillion/auth/redefinir-senha-form";

export default function RedefinirSenhaPage() {
  return (
    <GothicShell bare>
      <AuthScene title="Escolha uma nova senha.">
        <RedefinirSenhaForm />
      </AuthScene>
    </GothicShell>
  );
}
