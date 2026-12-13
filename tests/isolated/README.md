# Testes da crônica

Na raiz de vermillion, execute `npm test -- src tests/isolated` para rodar as suítes unitárias e as verificações SQL em memória. Para executar somente as verificações SQL, use `npm test -- tests/isolated`.

O Vitest cria uma instância PGlite descartável e carrega o contrato mínimo de teste de schema.sql, as quatro migrações vm_* e três exemplos de Sussurros. As identidades são locais. Nenhuma conexão com o projeto Supabase é necessária. Os arquivos schema.sql e whispers-demo.sql destinam-se apenas a essa suíte.

## Validação em um projeto Supabase de desenvolvimento

1. Confirme o isolamento do projeto, do Storage e das contas de teste. Use o esquema base do Vermillion e aplique as quatro migrações 20261214000001 a 20261214000004 na ordem numérica apenas nesse projeto.
2. Use dois personagens de teste publicados e públicos, um NPC publicado com retrato, um NPC oculto, um narrador e um administrador. Confira se o retrato em Vínculos e Mensagens corresponde ao Acervo e se o NPC oculto fica ausente.
3. Publique um Sussurro no Conselho. Confira o destaque em Início e a ausência de rascunhos no histórico do jogador. Verifique a recusa de publicação por narradores.
4. Na ficha do Conselho, altere a confiança com um motivo e verifique o histórico. O jogador deve ver somente a pontuação atual e a classificação. Confira o isolamento de vínculos pessoais e do diário, inclusive ao alternar contas.
5. Autorize um narrador para o NPC em Comunicações. Verifique envio, resposta, leitura, arquivamento e revogação. Confira que o operador não aparece para o jogador e que as conversas diretas ficam separadas das conversas em personagem.

O teste em memória não cobre PostgREST, o serviço de autenticação, políticas reais do Storage ou o conjunto completo das migrações anteriores.
