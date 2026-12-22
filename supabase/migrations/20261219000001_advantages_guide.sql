-- Guia Vermillion, pp. 4–16. Mantém os IDs históricos nas fichas.
insert into public.reference_advantages (kind,name,dots_min,dots_max,summary,lineage_restriction,source_document,source_page) values
  ('merit', 'Zerado', 1, 1, 'Exige Máscara 2. Seus registros verdadeiros foram apagados e você deixou de existir oficialmente.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '5'),
  ('merit', 'Sapateiro', 1, 1, 'Exige Máscara 2. Crie identidades em três dias por ponto ou encomende em um dia por ponto, em troca de um favor.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '5'),
  ('background', 'Favor Menor', 1, 3, 'Um vampiro deve um serviço a você. Pague metade do Mawla equivalente, arredondada para cima.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '7'),
  ('flaw', 'Dívidas de Favores', 1, 1, 'Você deve dois favores menores. Cada credor ganha 1 dado em conflitos sociais contra você, mesmo após o pagamento.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '7'),
  ('background', 'Favor de vida', 4, 6, 'Com autorização da narração, alguém deve a vida a você. Custa 3 pontos além do Favor Menor correspondente.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '7'),
  ('flaw', 'Compartilhado', 1, 2, 'No nível 1, você divide o local ou está de passagem. No 2, outro vampiro controla o imóvel e as reformas.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '8'),
  ('merit', 'Furcus', 1, 3, 'Escolha Rituais de Feitiçaria de Sangue ou Cerimônias de Oblívio. Some 1 dado por ponto à categoria no local.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '9'),
  ('merit', 'Oficina', 1, 5, 'Some 1 dado por ponto para construir, reparar ou desmontar equipamentos. Em local pequeno, escolha uma especialização.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '9'),
  ('merit', 'Estabelecimento Comercial', 2, 3, 'Gera renda e dá 2 dados em tarefas do ramo. Reduz a privacidade ou proteção e não se soma a Recursos.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '9'),
  ('flaw', 'Fedor', 1, 1, 'Perca 1 dado na sedução e 2 em Furtividade contra quem puder sentir seu cheiro.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '10'),
  ('flaw', 'Transparente', 1, 1, 'Perca 1 dado em testes de Subterfúgio. Você não pode adquirir pontos nessa Habilidade.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '10'),
  ('flaw', 'Alimentação Reservada', 1, 1, 'Você precisa de privacidade para beber de mortais. Não consegue se alimentar enquanto alguém observa.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '11'),
  ('flaw', 'Decomposição pela Fome', 2, 2, 'Com Fome 3 ou mais, perca 2 dados em testes físicos e interações sociais com mortais. Seu corpo começa a apodrecer.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '12'),
  ('flaw', 'Escravo do Laço', 2, 2, 'Uma única prova da vitae de outro vampiro cria o Laço completo. Combine com a narração o Laço do seu Senhor.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '13'),
  ('flaw', 'Dupla Maldição', 2, 2, 'Você sofre a Perdição do clã e sua variante. Confirme ambas com a narração.', 'clan', 'Vermillion-Vantagens-e-Defeitos.pdf', '13'),
  ('merit', 'Sempre Preparado', 1, 1, 'Com acesso ao seu estoque, ganhe 2 dados para verificar se já tem uma ferramenta ou item de até Recursos 2.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('merit', 'Rede de Bicos', 2, 2, 'Uma vez por sessão, consiga um item, informação ou acesso como se tivesse Recursos, Contatos ou Influência 2.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('merit', 'Sorte do Diabo', 4, 4, 'Uma vez por sessão, com aval da narração, transfira um infortúnio a alguém próximo que possa assumir a culpa.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('merit', 'Nuit Mode', 2, 2, 'Com Potência do Sangue 0 ou 1, mantenha tatuagens e outras alterações ao despertar. Acima de 1, o efeito é suspenso.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('merit', 'Vontade Temperada', 3, 3, 'Exige Dominação e Presença 0. Perceba seu uso contra você e ganhe 2 dados para resistir uma vez por sessão.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('merit', 'Intocável', 5, 5, 'Uma vez por história, evite punição oficial de expulsão ou destruição. Ainda pode haver retaliação privada.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('flaw', 'Vontade Fraca', 2, 2, 'Perca 1 dado social contra superiores. Você não pode resistir ativamente à influência mental ou emocional.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('flaw', 'Sede de Conhecimento', 1, 1, 'Escolha um assunto. Ao poder estudá-lo, teste Força de Vontade com Dificuldade 3 para resistir à obsessão.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('flaw', 'Atração pelo Risco', 1, 1, 'Diante de uma tentação arriscada e inédita, perca 2 dados em todas as ações até ceder ou encerrar a cena.', null, 'Vermillion-Vantagens-e-Defeitos.pdf', '14'),
  ('merit', 'Sangue Favorecido', 4, 4, 'Compre Disciplinas sem provar o sangue de quem as possui. O custo de XP permanece. Incompatível com Sangue Confuso.', 'caitiff', 'Vermillion-Vantagens-e-Defeitos.pdf', '15'),
  ('merit', 'Marca de Caim', 2, 2, 'Ganhe 2 dados ao intimidar quem crê em Caim. Na diablerie contra você, o agressor perde o bônus de Potência do Sangue.', 'caitiff', 'Vermillion-Vantagens-e-Defeitos.pdf', '15'),
  ('merit', 'Imitador', 3, 3, 'Ao beber 1 de Fome de um vampiro, copie um poder e sua Perdição por uma noite, até o nível da sua maior Disciplina.', 'caitiff', 'Vermillion-Vantagens-e-Defeitos.pdf', '15'),
  ('merit', 'Marcado pelo Sol', 5, 5, 'No primeiro turno ao sol, sofra 1 dano Agravado de Força de Vontade. Depois, o dano solar é Superficial na cena.', 'caitiff', 'Vermillion-Vantagens-e-Defeitos.pdf', '15'),
  ('merit', 'Alimentação Rápida', 0, 0, 'Uma vez por cena, sacie 1 de Fome em um turno, incluindo o tempo de fechar a ferida.', 'thin_blood', 'Vermillion-Vantagens-e-Defeitos.pdf', '16'),
  ('merit', 'Sonhador Lúcido', 0, 0, 'Uma vez por sessão, peça uma pista durante o sono diurno com base nas lembranças da noite ou em um sonho.', 'thin_blood', 'Vermillion-Vantagens-e-Defeitos.pdf', '16'),
  ('flaw', 'Terror Noturno', 0, 0, 'Uma vez por sessão, pesadelos invadem sua percepção. Perca 1 dado em todas as ações até o fim da cena.', 'thin_blood', 'Vermillion-Vantagens-e-Defeitos.pdf', '16'),
  ('flaw', 'Fome sem Fim', 0, 0, 'Uma vez por cena, ao se alimentar, você sacia 1 de Fome a menos.', 'thin_blood', 'Vermillion-Vantagens-e-Defeitos.pdf', '16'),
  ('flaw', 'Mordida Descuidada', 0, 0, 'Para fechar a ferida, teste Destreza + Medicina com Dificuldade igual à Fome saciada. Se falhar, a vítima corre perigo.', 'thin_blood', 'Vermillion-Vantagens-e-Defeitos.pdf', '16');

update public.reference_advantages set kind='merit' where name='Vínculo Curto';
update public.reference_advantages set dots_min=2 where name='Aliados';
update public.reference_advantages set dots_max=2 where name='Inimigos';
update public.reference_advantages set dots_max=3 where name='Adversário';
update public.reference_advantages set dots_max=5 where name in
  ('Infâmia','Refúgio Assombrado','Arsenal Oculto','Cela','Vigias','Laboratório','Biblioteca',
   'Saída Secreta','Sistema de Segurança','Proteção Mística');

alter table public.character_advantages drop constraint character_advantages_dots_check,
  add constraint character_advantages_dots_check check (dots between 0 and 6);

create or replace function save_character_advantages(
  p_character_id uuid,
  p_expected_version integer,
  p_merits jsonb,
  p_flaws jsonb
)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
  cfg jsonb;
begin
  v_character := check_character_version(p_character_id, p_expected_version);

  select settings into cfg from chronicles where id=v_character.chronicle_id;
  if exists (
    select 1 from (
      select item, item->>'kind' expected from jsonb_array_elements(p_merits) item
      union all select item, 'flaw' from jsonb_array_elements(p_flaws) item
    ) rows_to_save
    left join reference_advantages a on a.id = nullif(item->>'ref_id','')::uuid
    where (item->>'source') is distinct from 'base_budget'
      or (a.id is null and (nullif(item->>'ref_id','') is not null or (item->>'dots')::int not between 1 and 5))
      or (a.name='Favor de vida' and (cfg->>'allow_life_boon') is distinct from 'true')
      or (a.name in ('Arcaico','Vivendo no Passado') and (cfg->>'ancilla_creation') is distinct from 'true')
      or (a.name='Status' and v_character.lineage='caitiff')
      or (a.id is not null and ((item->>'dots')::int not between a.dots_min and a.dots_max
        or a.kind::text is distinct from expected
        or (a.lineage_restriction is not null and a.lineage_restriction is distinct from v_character.lineage::text)))
  ) then raise exception 'Vantagem ou Defeito inválido.'; end if;
  delete from character_advantages where character_id = p_character_id and source = 'base_budget';
  delete from character_flaws where character_id = p_character_id and source = 'base_budget';

  insert into character_advantages (character_id, kind, ref_id, custom_label, dots, source)
  select
    p_character_id,
    (item->>'kind')::text,
    nullif(item->>'ref_id', '')::uuid,
    nullif(item->>'custom_label', ''),
    (item->>'dots')::smallint,
    'base_budget'
  from jsonb_array_elements(p_merits) as item;

  insert into character_flaws (character_id, ref_id, custom_label, dots, source)
  select
    p_character_id,
    nullif(item->>'ref_id', '')::uuid,
    nullif(item->>'custom_label', ''),
    (item->>'dots')::smallint,
    'base_budget'
  from jsonb_array_elements(p_flaws) as item;

  update characters
    set version = version + 1, creation_step = greatest(creation_step, 6)
  where id = p_character_id
  returning * into v_character;

  return v_character;
end;
$$;
