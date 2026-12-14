-- A categoria continua armazenada pelo nome nas anotações existentes.
create table vm_private.journal_categories (
  pc_id uuid references public.characters(id) on delete cascade,
  name text check (length(name) between 1 and 80),
  icon text not null check (length(icon) between 1 and 32),
  position bigint not null,
  primary key (pc_id, name)
);
alter table vm_private.journal_categories enable row level security;
revoke all on vm_private.journal_categories from public, anon, authenticated;

insert into vm_private.journal_categories(pc_id, name, icon, position)
select pc_id, category, 'Feather', row_number() over (partition by pc_id order by category)
from vm_private.journal where category <> '' group by pc_id, category;

create function public.vm_journal_categories(op text, p jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, vm_private, pg_temp as $$
declare
  pc uuid := (p->>'pc')::uuid;
  realm uuid := (select id from public.chronicles where slug='vermillion');
  original text := p->>'original';
  label text := btrim(p->>'name');
  current_position bigint;
  other_position bigint;
begin
  if auth.uid() is null or realm is null or not owns(pc,realm) then raise insufficient_privilege; end if;
  if op is distinct from 'list' then
    perform pg_advisory_xact_lock(hashtextextended(pc::text, 93));
    if op='create' then
      insert into journal_categories values(pc,label,p->>'icon',
        (select coalesce(max(position),0)+1 from journal_categories where pc_id=pc));
    else
      select position into strict current_position from journal_categories where pc_id=pc and name=original;
      if op in ('rename','delete') then
        if op='delete' then
          label := '';
          delete from journal_categories where pc_id=pc and name=original;
        else
          update journal_categories set name=label, icon=p->>'icon' where pc_id=pc and name=original;
        end if;
        if label<>original then
          update journal set category=label, revision=revision+1 where pc_id=pc and category=original;
        end if;
      elsif op in ('up','down') then
        select case when op='up' then max(position) filter(where position<current_position)
                    else min(position) filter(where position>current_position) end
          into other_position from journal_categories where pc_id=pc;
        if other_position is not null then
          update journal_categories set position=case when position=current_position then other_position else current_position end
          where pc_id=pc and position in (current_position,other_position);
        end if;
      else raise invalid_parameter_value;
      end if;
    end if;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('name',name,'icon',icon) order by position),'[]')
    from journal_categories where pc_id=pc);
end $$;
revoke all on function public.vm_journal_categories(text,jsonb) from public,anon;
grant execute on function public.vm_journal_categories(text,jsonb) to authenticated;
