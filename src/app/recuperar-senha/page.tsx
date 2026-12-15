import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AuthScene } from "@/components/vermillion/auth-scene";
import { RecuperarSenhaForm } from "@/components/vermillion/auth/recuperar-senha-form";

export default function RecuperarSenhaPage() {
  return (
    <GothicShell dashboard>
      <AuthScene account title="Recuperar o acesso." intro="Informe o email da sua conta e enviaremos um link para escolher uma nova senha.">
        <RecuperarSenhaForm />
      </AuthScene>
    </GothicShell>
  );
}
