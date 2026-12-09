-- player_notes ganha título (igual character_notes já tinha) — os
-- cards de notas de jogador também mostram um título curto, não só
-- categoria + corpo.
alter table player_notes add column title text;
