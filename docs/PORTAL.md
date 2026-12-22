# Integração com o Acervo da Narração

Somente o Worker inicia chamadas. O Next.js responde a consultas e gravações assinadas em POST /api/webhooks/portal. O Worker consulta fichas a cada minuto e cria dossiês pelo ID da ficha, sem receber gravações do portal dos jogadores. Na ativação, só as fichas públicas já publicadas entram automaticamente. As antigas não públicas aguardam publicação. Fichas novas entram desde o rascunho. O D1 guarda os dossiês privados e vínculos. Para preservar históricos e referências, o Supabase guarda o Códice, o status e as notas vinculadas. A edição desses dados pertence à administração do acervo. Os jogadores veem o conteúdo publicado e o status autorizado, sem acesso às notas da equipe.

## Preparação e publicação

1. Use primeiro um par de ambientes de homologação com dados fictícios. Confira os commits das duas branches, incluindo as alterações locais ainda não publicadas. Faça backup dos bancos. Planeje uma janela curta sem edições, pois as migrações removem as permissões do Conselho antigo.
2. Gere uma chave por ambiente com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Salve o mesmo valor em PORTAL_WEBHOOK_SECRET no Worker e na Vercel, sem prefixo público. Configure somente no Worker PORTAL_WEBHOOK_URL=https://DOMINIO-DOS-JOGADORES/api/webhooks/portal. Use o domínio final sem redirecionamentos ou proteção de preview que intercepte o POST. No Next.js confira NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY do mesmo projeto. Remova NARRATORS_WEBHOOK_URL e NARRATORS_WEBHOOK_SECRET caso existam.
3. Confira o projeto Supabase vinculado com `npx supabase migration list` e `npx supabase db push --dry-run`. Confira inclusive as migrações anteriores de status e notas. Resolva divergências no histórico antes de seguir. Execute `npx supabase db push` até 20261222000001_vm_portal_bonds.sql. A migração antiga de entrega é mantida por compatibilidade e a última desliga os gatilhos e a permissão de envio. Confirme que existe a crônica vermillion.
4. No acervo de teste, confirme os recursos antes de aplicar as migrações D1. Em produção, use o código e a autenticação do projeto oficial. Confira o esquema e aplique somente as alterações necessárias pelo fluxo oficial. Veja os comandos no final.
   No console do D1 oficial consulte `PRAGMA table_info(portal_members);`, `PRAGMA table_info(deleted_entries);` e `SELECT type,name,sql FROM sqlite_master WHERE name LIKE 'portal_%';`. Compare com 0014_coowners.sql e 0015_portal_links.sql. Se coowner já existe, não repita o ALTER. O gatilho depende de deleted_entries(scope,id). No projeto oficial, prepare apenas as alterações faltantes com a numeração de produção. Revise as pendências e teste em uma cópia antes de aplicá-las pelo fluxo oficial. Preserve vínculos experimentais existentes.
5. Publique o Next.js na Vercel e depois o acervo pelo projeto correspondente ao ambiente. A cópia local do acervo usa autenticação própria e exclui dados e rotinas de produção.
6. Execute a validação abaixo antes de liberar edições. Repita a sequência com os recursos e segredos de produção. O Worker inclui uma tarefa agendada no wrangler.toml e exige 0016_character_imports.sql no D1.

## Arte pública de NPCs

Na administração do acervo, abra o dossiê do NPC, entre em **Ficha vinculada** e confira o nome e o identificador. Em **Arte do NPC para os jogadores**, escolha retrato principal, retrato vampírico ou galeria. Selecione um arquivo de até 8 MB, confira a prévia e clique em **Enviar imagem**. O envio usa o ID público e preserva a galeria interna. Se o NPC ainda não existe no Códice, salve o cadastro público primeiro e vincule-o no dossiê. Arquivos no Storage público são acessíveis mesmo em rascunhos.

## Validação

- No acervo, entre com uma conta administrativa. Crie um dossiê e vincule uma ficha aprovada em Ficha e Corte, conferindo o nome e a conta. Registre um status com motivo e uma nota de ficha. Recarregue os dois portais. Confira o histórico na narração e apenas a pontuação permitida na ficha do jogador. Verifique uma nota de conta em duas fichas do mesmo jogador.
- Com um membro comum, confira que o Códice administrativo e as notas privadas não estão disponíveis. Um POST sem assinatura no endpoint dos jogadores deve retornar 401 com segredo configurado. A assinatura HMAC-SHA256 cobre o horário em milissegundos, ponto e corpo original. A tolerância é de 60 segundos.
- Em Códice dos jogadores, edite um registro existente. Crie um clã de teste e use seu identificador em um NPC. Crie um local. Salve ambos em rascunho, envie imagens públicas e confira que as fichas ainda não aparecem em uma sessão anônima. Publique e confira o Códice em uma nova consulta. Clãs ficam públicos ao salvar. Use apenas imagens destinadas a acesso público. A remoção desassocia o arquivo, que permanece no Storage.
- Edite o mesmo registro em duas janelas. A segunda gravação com versão antiga deve falhar sem sobrescrever a primeira. Se faltar confirmação, recarregue antes de reenviar. Não há fila offline.
- Crie ou renomeie uma ficha no site dos jogadores. Confira o dossiê após a próxima consulta, inclusive para rascunhos. Altere a afinidade de um NPC publicado em Ficha e Corte. Reabra a ficha como proprietário e confira retrato, nome e nível, sem o motivo. Confira que os antigos formulários do Conselho não estão disponíveis.
- Testes locais dos jogadores com `npx vitest run tests/isolated/night.test.ts tests/isolated/portal-webhook.test.ts`. Execute `npm test` no acervo. Para a suíte completa dos jogadores, use apenas um Supabase descartável em .env.local, pois os testes de integração gravam dados.

## Reversão

Para interromper as chamadas, remova o segredo nos dois serviços e publique novamente. Para voltar ao Conselho anterior, suspenda edições, use scripts/rollback-portal.sql com a conta de migração após a sequência completa e restaure as versões anteriores dos aplicativos. Preserve os bancos e arquivos. Os novos retratos de clãs usam portrait_path e não aparecem no índice legado. Para reativar, faça uma nova migração de permissões após revisão.

## Comandos de publicação no PowerShell

As pastas de integração são worktrees locais da branch feature/integracao-portais. As mudanças ainda não commitadas só existem nessas pastas. O deploy pela CLI inclui o código local. Não exclua as worktrees antes de salvar e revisar as alterações no Git. Confira também as mudanças vindas das main locais. Um push de branch não inclui arquivos sem commit.

### 1. Verificar e testar

Use Node 24. Execute na mesma janela do PowerShell. Primeiro use projetos separados de homologação. Repita com dados de produção somente após aprovação dos testes e backup. Pare se algum comando falhar.

~~~powershell
$raiz = 'E:\DEV\Projetos\Vermilion'
$j = Join-Path $raiz 'vermillion-integracao'
$n = Join-Path $raiz 'Vermillion---Narradores-integracao'
Set-Location $j
git worktree list
git status --short --branch
npm ci
npx next typegen
npx tsc --noEmit
npx vitest run tests/isolated/night.test.ts tests/isolated/portal-webhook.test.ts
Set-Location $n
git worktree list
git status --short --branch
npm test
npx wrangler@4 login
npx wrangler@4 whoami
~~~

### 2. Preparar os jogadores

Gere uma chave diferente por ambiente. Execute o comando em terminal privado e guarde o valor em um gerenciador de senhas. Não publique a chave nem a cole em comandos. Vincule o projeto Vercel correto (o original dos jogadores se chama vermillion). Para homologação, use um projeto separado com seu próprio domínio e banco. O parâmetro production abaixo se refere ao ambiente principal do projeto selecionado.

~~~powershell
Set-Location $j
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npx vercel login
npx vercel link
npx vercel env ls production
npx vercel env add PORTAL_WEBHOOK_SECRET production --sensitive
npx supabase login
npx supabase projects list
$ref = Read-Host 'Project Ref do Supabase deste ambiente'
npx supabase link --project-ref $ref
npx supabase migration list
npx supabase db push --dry-run
~~~

Se o segredo já existir, preserve o valor compartilhado ou atualize-o com vercel env update nos dois ambientes correspondentes de forma coordenada. Confira na Vercel NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY. Antes de publicar, confirme no painel Supabase que há um backup recente e revise todas as migrações pendentes. As migrações do Conselho bloqueiam edições antigas. Não prossiga com divergências ou com o acervo oficial ainda sem o código de integração pronto para publicação.

### 3. Preparar o Worker de teste

Somente para o Worker de desenvolvimento já inicializado com DB, BUCKET, OWNER_EMAIL e ARCHIVE_KEY. Se o ambiente estiver vazio, siga primeiro o README do acervo para inicializar a proprietária. Não substitua as chaves existentes. Os comandos de segredo podem criar novas versões do Worker.

~~~powershell
Set-Location $n
Get-Content wrangler.toml
npx wrangler@4 secret list
npx wrangler@4 d1 migrations list DB --remote
npx wrangler@4 d1 migrations apply DB --remote
npx wrangler@4 secret put PORTAL_WEBHOOK_SECRET
npx wrangler@4 secret put PORTAL_WEBHOOK_URL
npx wrangler@4 deploy --dry-run
~~~

Informe a chave da etapa 2 e a URL HTTPS final dos jogadores terminada em /api/webhooks/portal, sem barra final. Não use um preview protegido por login.

### 4. Publicar e conferir em homologação

~~~powershell
Set-Location $j
npx supabase db push
npx vercel --prod
Set-Location $n
npx wrangler@4 deploy
$base = (Read-Host 'URL HTTPS final dos jogadores').TrimEnd('/')
curl.exe -s -o NUL -w "%{http_code}" -X POST "$base/api/webhooks/portal" -H "Content-Type: application/json" -d "{}"
~~~

Espere 401 no POST sem assinatura. 503 sugere segredo ausente ou inválido. Um redirecionamento indica que é necessário revisar o domínio. Só a validação funcional com uma operação assinada no acervo confirma o vínculo. Siga a seção Validação e confira também que a arte do dossiê interno permaneceu igual.

### 5. Produção oficial

A cópia dos narradores está configurada para vermillion-acervo-teste. Não aponte o wrangler.toml de desenvolvimento para o D1 oficial. Não execute a sequência de migrações de teste em produção. A versão oficial usa autenticação gerenciada. Integre nela as rotas do catálogo e dos vínculos, a assinatura do webhook, o controle de acesso administrativo e as telas, preservando a autenticação e os ativos oficiais.

Se o projeto oficial usar Wrangler e D1 com binding DB, execute a inspeção abaixo **no projeto oficial**. Se o serviço for gerenciado sem Wrangler, use o painel do provedor e seu fluxo de publicação. Não há configuração oficial nesse workspace para confirmar o comando de publicação do acervo em produção.

~~~powershell
$oficial = Read-Host 'Pasta do projeto oficial dos narradores'
Set-Location $oficial
npx wrangler@4 whoami
npx wrangler@4 d1 execute DB --remote --command "PRAGMA table_info(portal_members)"
npx wrangler@4 d1 execute DB --remote --command "SELECT name,sql FROM sqlite_master WHERE name IN ('portal_links','portal_one_account','portal_remove_link','deleted_entries')"
~~~

Após backup, use o fluxo de migração do projeto oficial para incluir a coluna coowner somente se necessária e ausente, e os objetos compatíveis de 0015_portal_links.sql. Configure PORTAL_WEBHOOK_SECRET e PORTAL_WEBHOOK_URL no servidor oficial. Com a versão oficial pronta, repita a etapa 2 para os jogadores de produção, execute os dois comandos abaixo e publique o acervo pelo fluxo oficial. Valide novamente. Se precisar interromper, siga a seção Reversão.

~~~powershell
Set-Location $j
npx supabase db push
npx vercel --prod
~~~
