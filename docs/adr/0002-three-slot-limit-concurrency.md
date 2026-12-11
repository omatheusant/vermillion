# ADR 0002 — Limite de 3 personagens ativos via `slot_number` + advisory lock

## Contexto

O documento mestre exige, em dois pontos diferentes, regras aparentemente conflitantes: (a) "cada usuário pode possuir no máximo 3 personagens não arquivados... garanta atomicamente, mesmo sob requisições simultâneas"; (b) a configuração da crônica no Conselho lista "máximo de slots" como ajustável pelo narrador. Contar personagens no backend antes de inserir não é atômico sob concorrência (duas requisições simultâneas podem passar na contagem antes de qualquer uma inserir).

## Decisão

1. **O teto é fixo em 3, não configurável por crônica.** Resolve a contradição a favor da regra de produto mais explícita e mais citada (critério de aceite #12). O item "máximo de slots" sai da lista de ajustes do Conselho.
2. `characters` ganha uma coluna `slot_number SMALLINT CHECK (slot_number BETWEEN 1 AND 3)`, nula quando `status = 'archived'`.
3. Constraint `UNIQUE (owner_id, chronicle_id, slot_number) WHERE status <> 'archived'` garante que nunca existam dois personagens ativos da mesma dupla usuário+crônica com o mesmo slot.
4. Um trigger `BEFORE INSERT` (e `BEFORE UPDATE OF status` quando status sai de `archived`) chama `pg_advisory_xact_lock(hashtextextended(owner_id::text || ':' || chronicle_id::text, 0))` — lock de **transação** (não de sessão), compatível com o pooler do Supabase em modo transação (Supavisor/PgBouncer) — antes de procurar o primeiro slot livre entre 1 e 3. Se não houver slot livre, a transação levanta uma exceção de negócio (`P0001` com mensagem padronizada), que o backend traduz para erro amigável.

## Consequências

- A checagem de "slots restantes" no frontend (dashboard, botão "Novo personagem") é só UX — a garantia real está no banco.
- Lock de transação é liberado automaticamt ao fim do `INSERT`/transação, sem risco de lock pendurado mesmo com conexões recicladas pelo pooler.
- Arquivar um personagem libera o slot (ADR 0006 trata isso como via de mão única no MVP).

## Alternativas rejeitadas

- **Contar linhas no app antes do insert**: rejeitado — corrida clássica (`SELECT COUNT` + `INSERT` em transações separadas).
- **`SERIALIZABLE` isolation sem advisory lock**: funciona, mas exige retry logic genérica no app para `serialization_failure`, mais complexo que a trava explícita.
- **Trigger que faz `COUNT(*)` com `FOR UPDATE` na própria tabela `characters`**: funciona mas exige lock de range mais pesado e é mais sensível a index bloat; o advisory lock por `(owner_id, chronicle_id)` é mais barato e direto.

## Atualização (2026-11-22) — teto reduzido para 2 slots, só 1 liberado

Decisão de produto (não motivada por concorrência nem por regra de V5): o teto deixa de ser 3 e passa a ser **2 slots conceituais** por usuário+crônica, dos quais hoje **só o 1º está liberado**. **Atualização 2026-12-11:** o 2º slot deixou de aparecer na UI (antes era exibido bloqueado com cadeado, "em breve") — a existência dele é informação oculta para o jogador. Sem data ou condição de desbloqueio definida — destravar é uma mudança manual de código futura, nunca uma configuração de crônica (o item 1 desta ADR continua valendo: isso não é algo que o narrador ajusta) e nunca um paywall (projeto é zero monetização).

Implementação (migration `20261122100001_two_slot_limit_second_locked.sql`):

- `characters_slot_number_check` **não muda** e continua `BETWEEN 1 AND 3` — existem linhas de seed/demo (`demo-jogador`) com `slot_number` 2 e 3 de quando o teto era 3; apertar o CHECK agora quebraria esses dados sem necessidade. A restrição de produto vive só na função de atribuição, não no CHECK.
- `assign_character_slot()` só sorteia dentro de `unnest(array[1])`, não mais `array[1,2,3]` — o 2º slot continua válido no domínio da coluna (por compatibilidade com dados antigos) mas nunca é atribuído a partir desta migration, enquanto esse array não for ampliado de volta para `array[1,2]`. Destravar o 2º slot no futuro é só essa linha, sem nova migration de schema.
- `uq_active_slot` (índice parcial) e o advisory lock por `(owner_id, chronicle_id)` não mudaram — a garantia atômica contra corrida continua idêntica, só o teto numérico mudou.
- Mensagens de erro (`assign_character_slot`, `enforce_chronicle_settings_shape`) atualizadas para não citar mais o número 3.

Todo texto de produto/UI que falava em "3 personagens"/"3 slots" (CLAUDE.md, documento mestre, `docs/DATA_MODEL.md`, `docs/GLOSSARY.md`, `docs/PRODUCT_BRIEF.md`, `docs/UX_FLOW.md`, testes de concorrência e E2E) foi atualizado nesta mudança para refletir 2 slots / 1 liberado.
