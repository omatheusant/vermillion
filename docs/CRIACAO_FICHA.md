# Criação de personagem · revisão de dezembro de 2026

## Aplicação

Aplique `supabase/migrations/20261216000004_character_creation.sql` pelo fluxo de migrações do Supabase, primeiro em uma cópia isolada com as migrações anteriores. Faça backup antes da atualização. Aplique o SQL e a versão da aplicação na mesma janela de manutenção. Clientes antigos perdem acesso às gravações diretas de Habilidades, Disciplinas e envio. Em caso de falha, reverta a transação antes de abrir a aplicação. Após novas gravações, preserve os dados novos e faça uma migração corretiva em vez de apagar as colunas.

A chave `SUPABASE_SERVICE_ROLE_KEY` é necessária no servidor, junto às variáveis Supabase já utilizadas pelo site. As ações validam a sessão com Auth e verificam a posse. Apenas o adaptador em `src/lib/creation-commit.ts` chama a RPC privilegiada de criação. A RPC confere novamente o proprietário, a participação na crônica, o status e a versão sob trava. Não conceda essa função a jogadores. As demais etapas usam RPCs autenticadas.

## Configuração da crônica

- Em **Conselho → Configuração**, mantenha **Sabá** entre as seitas habilitadas e marque **Autorizar Sabá para jogadores desta crônica** para permitir novas fichas da seita. Desmarcar a autorização restringe novamente as escolhas. A chave é `chronicles.settings.sabbat_players`, desativada por padrão. A lista histórica de seitas continua independente dessa autorização. A migração não converte seitas de personagens ou NPCs.
- A narração pode definir `settings.reference_date` em formato AAAA-MM-DD. Sem o dia de referência, o limite considera só o ano da crônica, 2027. Datas incompletas permitem idade declarada ou desconhecida.
- A configuração de orçamento inicial tem valores padrão de 7 pontos de Vantagens, 2 de Defeitos e Humanidade 7. A Humanidade de novas fichas é fixada nos marcadores na criação. O cálculo preserva a base de Humanidade e Potência de Sangue já registrada. O sistema não deduz geração nem enquadramento de recém-Abraçado a partir das datas.
- O método sem pacote de caça para recém-Abraçados é uma declaração sujeita à revisão do Conselho. Conflitos de Perdição, concessões de especializações e restrições de alimentação exigem revisão, sem substituição de benefícios pelo sistema.

## Gravação e compatibilidade

O carrossel usava o primeiro clã como opção inicial e chamava a função de seleção em cada navegação. Isso alterava o rascunho apenas ao ver outro cartão. A etapa 5 só consultava o clã persistido, e o passo a passo permitia trocar de página sem gravar. A RPC anterior apagava todas as Disciplinas na troca. A prévia agora é independente da confirmação, a navegação interna aguarda a gravação e o banco conserva a distribuição compatível. O controle de versão rejeita gravações atrasadas.

A etapa 5 reúne a distribuição 2+1, a escolha do predador e a escolha dos poderes. Os catálogos tipados ficam em `src/domain/v5/catalog.ts` e `predators.ts`. As traduções locais continuam associadas aos mesmos IDs, incluindo Rapidez para Celeridade. As regras de criação estão em `creation.ts`. Poderes e textos do Conselho permanecem preservados.

A base permanece nas tabelas originais. O campo privado `character_details.creation_choices` registra o método, alternativas, textos, poderes, ritual e cerimônia. A aplicação calcula os bônus a partir dessas escolhas, inclusive na revisão e na Ficha Viva. Exportações e snapshots privados contêm a base e as escolhas em separado. Consumidores externos que só leem os pontos base não recebem totais recalculados. Não houve integração com outros bancos.

Fichas com totais anteriores recebem um aviso para conferência. Não há aplicação retroativa de um predador. As especializações sem origem comprovada permanecem no banco até a conferência pelo dono. Uma reserva nova custa 3 XP e reduz o saldo disponível imediatamente. O Conselho efetiva o lançamento ao aprovar a ficha, conforme a regra de aprovação da crônica. A recarga ou uma repetição da gravação com a versão antiga não debita novamente.

O resumo opcional inicia vazio. A view `public_characters` permite o resumo apenas para membros da crônica e somente em fichas públicas publicadas. O perfil continua exibindo os demais campos públicos preexistentes. História humana, Abraço, relações, dados de caça e notas ficam no caminho de leitura privado. Ocupação e resumo também exigem liberação após o envio.

## Verificação antes de liberar

1. Rode `npm run typecheck`, `npm run lint`, `npm test -- src tests/isolated` e `npm run build`. A suíte isolada usa PGlite e não precisa de credenciais reais.
2. Em homologação isolada, use contas de jogador e narrador. Rode os testes de integração e `npm run test:e2e` apenas com URLs e chaves da homologação. Essas suítes criam usuários, alteram configurações e podem aprovar e publicar fichas.
3. Confira o fluxo de Tzimisce com Scene Queen, reabertura, solicitação de mudanças e aprovação. Valide o perfil com outro membro, visitante e usuário de outra crônica. Use uma frase privada exclusiva e procure-a também no HTML e no payload da rota pública.
4. Confira fichas antigas com o Conselho antes de reclassificar especializações e pontos sem origem. Verifique se o orçamento atual, a data do cenário e a política de seitas correspondem às decisões da mesa.

## Ficha V5 e revisão administrativa

Referência usada: ficha nas páginas 428 e 429 do PDF local do Livro Básico V5, tabela de Potência de Sangue na página impressa 216.

- Identidade e linhagem (1 e 2) incluem nome real privado, conceito, ambição, desejo, clã, senhor e datas. Sem dia da crônica, a idade é a que o personagem completa em 2027. A data de morte corresponde ao Abraço.
- Atributos, perícias, especializações, disciplinas, predador, vantagens, defeitos, convicções e pilares permanecem nas etapas 3 a 7. Os princípios vêm da configuração da crônica e a maldição vem do catálogo do clã.
- História (8) inclui geração, ressonância e traços distintivos privados. Condição mostra saúde, força de vontade, fome, humanidade e efeitos da potência. Evolução soma XP efetivado e separa as reservas.
- Conselho → Personagens → personagem. O administrador registra o que autorizou antes de liberar a ficha inteira. Pedir ajustes também abre a edição. O envio, a finalização, uma mudança de estado ou o bloqueio administrativo fecham a janela. A versão anterior deixa de valer. A ficha publicada permanece pública e cada salvamento tem efeito imediato.
- O histórico administrativo começa na migração. Compare o pedido com as mudanças de mesmo identificador. Coleções regravadas são comparadas sem IDs transitórios. Transações recusadas não produzem alterações. Uma liberação antiga em ajustes permanece aberta, sem atribuir autoria retroativa.
- Em caso de falha, feche as janelas pelo Conselho e reverta o frontend. Preserve tabelas e registros de auditoria e corrija o banco em uma nova migração. Não restaure as permissões antigas de escrita.
