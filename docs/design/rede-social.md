# Rede social dos personagens — plano

Status: fases 1, 2 e 3 prontas (2026-12-12).

Uma rede no estilo Instagram **dentro da crônica**: quem posta, curte, comenta e segue é o
**personagem**, não o jogador. Cada post novo vira um embed no Discord com link direto.

## Decisões já tomadas (2026-12-12)

| Tema | Decisão |
|---|---|
| Visibilidade | Só membros logados da crônica. Visitante e link do Discord passam pelo login. |
| Quem tem perfil | Um perfil por **personagem aprovado** + perfis de **NPC** operados pelos narradores. |
| Moderação | Posts entram na hora; narradores apagam qualquer post, comentário ou story; qualquer um denuncia. |
| Discord | Só posts do feed viram embed (canal escolhido no painel do Conselho). Stories ficam no site. |

## Em aberto

- **Nome da rede dentro do mundo** (ex.: "Nocturne", "Vigil", "Lanterna"). Aparece no topo, nos embeds e no menu.
- Personagem **arquivado/morto**: perfil fica como memorial somente leitura (proposta) ou some?
- Limite de imagens por post (proposta: até 4, carrossel) e de posts por dia (proposta: sem limite, só moderação).

## Experiência

- **Identidade ativa**: no topo, um seletor "Postando como…" (como trocar de conta no Instagram). Jogador vê o
  seu personagem ativo; narrador vê também os NPCs.
- **Feed** (`/app/rede`): posts de quem o personagem segue + os próprios, do mais novo ao mais antigo, rolagem
  infinita. Curtir (inclusive duplo toque na imagem), comentar, abrir o post.
- **Explorar**: grade de todos os posts da crônica (comunidade pequena: é assim que se descobre gente) e busca de
  perfis por nome ou @.
- **Perfil** (`/app/rede/@handle`): avatar, nome, @, bio, contadores (posts, seguidores, seguindo), botão seguir,
  grade 3 colunas, destaque para o clã/cargo quando público. Link para a ficha pública no Códice, se existir.
- **Post** (`/app/rede/p/[id]`): imagem(ns) 4:5 ou 1:1, legenda, curtidas, comentários. É o destino do link do
  Discord.
- **Stories**: anel no topo do feed, imagem vertical 9:16 com legenda curta, some em 24 h, lista de quem viu
  para o dono.
- **Criar post**: escolher imagem → recortar (4:5 / 1:1, reaproveita `src/lib/image-crop.ts`) → legenda → publicar.
  Compressão para WebP no navegador antes do envio.
- **Notificações** no site: curtidas, comentários, novos seguidores.
- Estética: mesma linguagem gótica do site (não um clone visual do Instagram), modo Operate: leitura e toque
  primeiro.

## Modelo de dados (migrations + RLS)

| Tabela | Para quê |
|---|---|
| `social_profiles` | Perfil: `character_id` **ou** `npc_id` (exatamente um, únicos), `handle` único, nome, bio, avatar. |
| `social_posts` | Post: autor (perfil), legenda, `discord_message_id`, `removed_by`/`removed_reason` (moderação). |
| `social_post_media` | Imagens do post, em ordem (carrossel). |
| `social_likes` | (post, perfil) — chave composta, uma curtida por perfil. |
| `social_comments` | Comentário: post, perfil, texto. |
| `social_follows` | (seguidor, seguido) — chave composta. |
| `social_stories` + `social_story_views` | Story com `expires_at` (24 h) e quem viu. |
| `social_reports` | Denúncias (alvo, motivo, situação) para a fila do Conselho. |

Regras centrais, todas no banco (nunca só no client):

- Função `can_act_as_profile(profile_id)` (SECURITY DEFINER): verdadeiro se o usuário é dono do personagem
  **aprovado** daquele perfil, ou staff no caso de perfil de NPC. Toda escrita (post, curtida, comentário,
  follow, story) passa por ela na policy.
- Leitura de tudo só para membros da crônica (`chronicle_memberships`).
- Apagar: o próprio autor, ou staff (moderação registrada em `audit`, como nas fichas).
- Operações multi-tabela (post + mídias; remover post + limpar Discord) são funções Postgres (ADR 0007).
- Nada de `character_details` privado aparece no perfil social: o perfil tem campos próprios.

## Imagens

- Bucket **privado** `social`, leitura só para membros (URLs assinadas), escrita só por quem pode agir como o
  perfil.
- Upload **direto do navegador para o Storage** com URL de upload assinada (não passa pela função da Vercel,
  que limita o corpo a 4,5 MB).
- Stories expiradas: arquivos removidos por uma tarefa agendada diária (Vercel Schedules).

## Discord

- Novo campo no painel do bot (Conselho → Narrações → configuração): **canal da rede social**.
- Ao publicar, o servidor envia pelo bot um embed: autor (nome + avatar do perfil), legenda, a imagem e o botão
  "Ver post" com o link `/app/rede/p/[id]` (pede login, conforme a decisão de visibilidade).
- Como as imagens são privadas, o bot **anexa o arquivo** à mensagem (o Discord passa a hospedar aquela cópia);
  o link continua exigindo login para ver comentários e o resto.
- Post removido pela moderação → a mensagem do Discord é apagada junto.
- Falha no Discord nunca impede o post de ser publicado no site (fica registrado para reenviar).

## Fases

1. **Base** (feito) — perfis (criação ao escolher @, NPCs pela staff), seletor de identidade, criar post com recorte,
   feed, explorar, busca, perfil, seguir, curtir, comentar, moderação básica, embed no Discord.
2. **Stories e retorno** (feito) — stories 24 h com visualizações (limpeza dos vencidos a cada story novo),
   notificações no site geradas pelo banco, denúncias e fila em Conselho → Darkgram.
3. **Acabamentos** (feito) — @menções com notificação e autocompletar, #tags com página e "em alta" no
   Explorar, estatísticas para a staff (Conselho → Darkgram). Carrossel, duplo toque e memorial entraram na fase 1.

Cada fase fecha com build, typecheck, lint, testes (RLS e regras de domínio cobertas) e verificação visual.
