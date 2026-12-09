-- Painel do Conselho — moderação de staff que faltava:
-- 1) staff_archive_character: UX_FLOW.md já previa "* -> archived: só
--    o dono (ou staff com justificativa registrada em audit_events)" —
--    só a metade "dono" existia (archive_character, ADR 0006). Staff
--    arquivar sem ser dono sempre exige justificativa e fica em
--    audit_events, nunca silencioso.
-- 2) set_member_role: promover/rebaixar jogador <-> narrador <-> admin.
--    Só admin pode mudar papel de outro membro (nunca o próprio
--    narrador se promovendo), e nunca remove o último admin da
--    crônica (travaria toda a administração).

create or replace function staff_archive_character(p_character_id uuid, p_justification text)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
begin
  if p_justification is null or length(trim(p_justification)) = 0 then
    raise exception 'Justificativa é obrigatória para arquivar como staff.' using errcode = 'P0001';
  end if;

  select * into v_character from characters where id = p_character_id for update;
  if v_character is null then
    raise exception 'Personagem não encontrado.' using errcode = 'P0002';
  end if;
  if not is_chronicle_staff(v_character.chronicle_id) then
    raise exception 'Apenas staff da crônica pode usar esta ação.' using errcode = '42501';
  end if;
  if v_character.status = 'archived' then
    raise exception 'Personagem já está arquivado.' using errcode = 'P0001';
  end if;

  perform set_config('vermillion.via_rpc', 'on', true);
  update characters set status = 'archived' where id = p_character_id returning * into v_character;

  insert into audit_events (actor_id, character_id, chronicle_id, action, justification)
  values (auth.uid(), p_character_id, v_character.chronicle_id, 'character_archived_by_staff', p_justification);

  return v_character;
end;
$$;

grant execute on function staff_archive_character(uuid, text) to authenticated;

create or replace function set_member_role(p_chronicle_id uuid, p_user_id uuid, p_role chronicle_role)
returns chronicle_memberships
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_membership chronicle_memberships;
  v_admin_count integer;
begin
  if not exists (
    select 1 from chronicle_memberships
    where chronicle_id = p_chronicle_id and user_id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Apenas admins podem mudar o papel de um membro.' using errcode = '42501';
  end if;

  select * into v_membership from chronicle_memberships
  where chronicle_id = p_chronicle_id and user_id = p_user_id
  for update;

  if v_membership is null then
    raise exception 'Membro não encontrado nesta crônica.' using errcode = 'P0002';
  end if;

  if v_membership.role = 'admin' and p_role <> 'admin' then
    select count(*) into v_admin_count from chronicle_memberships
    where chronicle_id = p_chronicle_id and role = 'admin';

    if v_admin_count <= 1 then
      raise exception 'Não é possível remover o último admin da crônica.' using errcode = 'P0001';
    end if;
  end if;

  update chronicle_memberships set role = p_role where chronicle_id = p_chronicle_id and user_id = p_user_id
  returning * into v_membership;

  insert into audit_events (actor_id, chronicle_id, action, payload)
  values (
    auth.uid(),
    p_chronicle_id,
    'member_role_changed',
    jsonb_build_object('target_user_id', p_user_id, 'new_role', p_role)
  );

  return v_membership;
end;
$$;

grant execute on function set_member_role(uuid, uuid, chronicle_role) to authenticated;
