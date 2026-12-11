import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AuthScene } from "@/components/vermillion/auth-scene";
import { WaitlistForm } from "@/components/vermillion/waitlist-form";

export default function ListaDeEsperaPage() {
  return (
    <GothicShell>
      <AuthScene
        title="Entre na lista de espera."
        image="lista-de-espera"
        caption="A crônica abre em janeiro. Até lá, os portões seguem fechados."
        intro={
          <>
            O servidor do Discord onde Vermillion é jogada ainda está fechado. Deixe seu email e seu usuário do
            Discord — vamos avisar e enviar o convite assim que a crônica abrir.
          </>
        }
      >
        <WaitlistForm />
      </AuthScene>
    </GothicShell>
  );
}
