# Integração com o Acervo da Narração

O Supabase mantém as contas, fichas, NPCs, notas privadas e histórico da Corte. O D1 mantém os vínculos por ID, as observações locais e os dossiês. O Conselho conserva a revisão de fichas, permissões, bot e demais configurações. As notas e o gerenciamento da Corte ficam na narração. Uma ficha aberta consulta a pontuação a cada 15 segundos enquanto visível e ao voltar à aba.

## Publicação coordenada

Teste primeiro em bancos de homologação e guarde um backup. A migração de permissões bloqueia imediatamente as rotas antigas de edição de status e notas. Prepare os dois servidores antes de aplicá-la.

1. Configure o D1 e o Worker conforme o README do projeto de narração.
2. Gere duas chaves diferentes com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Configure os mesmos valores nos dois servidores. Use chaves distintas por ambiente e mantenha-as fora do navegador e do Git.
3. Configure no Next.js a URL final HTTPS do Worker em `NARRATORS_WEBHOOK_URL`, incluindo `/api/webhooks/portal`. O endpoint do Next.js também é `/api/webhooks/portal`. Não use URLs que redirecionam. Confirme que `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` estão disponíveis no servidor dos jogadores.
4. Após as migrações de fichas, NPCs, notas e Corte, aplique `20261216000005_vm_portal.sql` e `20261216000007_portal_delivery.sql` na ordem. Publique os dois serviços e verifique o agendamento `portal-delivery` da Vercel, a cada cinco minutos.
5. Crie um personagem e um NPC de teste. Confira os códigos PC e NPC no acervo. Aprove o personagem, altere o status no dossiê e confira a pontuação na ficha. Verifique se uma conta sem privilégios não consegue consultar notas ou motivos.

## Entrega e privacidade

| Direção | Segredo | Operações |
| --- | --- | --- |
| Narração → jogadores | `PORTAL_WEBHOOK_SECRET` | Listar, conferir vínculo, ler dados, alterar status, registrar notas e respostas ou excluir uma nota com suas respostas |
| Jogadores → narração | `NARRATORS_WEBHOOK_SECRET` | Criar dossiês e sincronizar nomes |

Cada requisição POST usa HMAC-SHA256 sobre o horário em milissegundos, um ponto e o corpo JSON original. Os cabeçalhos são `X-Portal-Timestamp` e `X-Portal-Signature`. A tolerância é de 60 segundos. As contas do portal são independentes das contas dos jogadores. Apenas administradores do portal recebem acesso às notas privadas, inclusive anotações de moderação já existentes.

A criação dispara o envio após a resposta da aplicação. O agendador recupera pendências de `vm_private.portal_outbox`, inclusive gravações por outros fluxos. A confirmação remove apenas a revisão entregue. Confira o volume e a idade das pendências pelos logs do agendador e pela tabela. Uma falha de entrega não desfaz a criação. O portal recebe ID, tipo, nome, revisão, indicação de criação e ID da conta responsável nos personagens. Rascunhos criam dossiês visíveis ao acervo, inclusive com o nome provisório. Dados de jogo, notas privadas e retratos não são replicados para o D1.

Fichas anteriores devem ser vinculadas manualmente. Renomear uma ficha antiga não cria outro dossiê. A exclusão na origem mantém o dossiê local e torna a origem indisponível. Corrija a associação pelo portal. A alteração de status exige ficha aprovada ou publicada e a revisão atual. Um conflito exige recarregar.

## Reversão

Para pausar o tráfego, remova as variáveis de integração dos dois serviços e reinicie. A fila permanece no banco. Para restaurar o Conselho anterior, use `scripts/rollback-portal.sql` com uma conta de migração e retorne às versões anteriores dos dois aplicativos. As notas, autorias, vínculos e pendências permanecem nos bancos. Para reativar após essa reversão, revise as permissões e os gatilhos com uma nova migração. As migrações originais não devem ser repetidas sobre objetos já criados.
