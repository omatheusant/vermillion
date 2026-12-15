import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AuthScene } from "@/components/vermillion/auth-scene";
import { RedefinirSenhaForm } from "@/components/vermillion/auth/redefinir-senha-form";

export default function RedefinirSenhaPage() {
  return (
    <GothicShell dashboard>
      <AuthScene account title="Escolha uma nova senha.">
        <RedefinirSenhaForm />
      </AuthScene>
    </GothicShell>
  );
}
