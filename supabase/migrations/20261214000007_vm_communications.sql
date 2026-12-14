-- As threads vm_mail continuam disponíveis em Conversas anteriores.
-- Identidades públicas são p:<personagem>, n:<npc> ou s:<apelido opaco de narrador>.
create table vm_private.speakers (
  account uuid primary key references public.profiles on delete cascade,
  alias uuid unique not null default gen_random_uuid()
);
create table vm_private.rooms (
  id uuid primary key default gen_random_uuid(),
  pair text unique, -- null para grupos
  title text not null check (length(title) between 1 and 90),
  description text not null default '' check(length(description)<=600),
  photo uuid, locked boolean not null default false,
  open_add boolean not null default false, open_edit boolean not null default false,
  created timestamptz not null default now()
);
create table vm_private.members (
  room uuid references vm_private.rooms on delete cascade, person text,
  admin boolean not null default false, muted boolean not null default false,
  pinned boolean not null default false, archived boolean not null default false,
  typing_until timestamptz, primary key(room,person)
);
create index members_person on vm_private.members(person);
create table vm_private.invites (
  room uuid references vm_private.rooms on delete cascade, person text,
  invited_by text not null, created timestamptz not null default now(),primary key(room,person)
);
create table vm_private.posts (
  seq bigint generated always as identity primary key,
  room uuid references vm_private.rooms on delete cascade,
  thread uuid not null default gen_random_uuid(), author text not null,
  recipients text[] not null default '{}',
  subject text not null default '' check(length(subject)<=200),
  body text not null check(length(body)<=16000),
  files uuid[] not null default '{}' check(cardinality(files)<=5),
  sent timestamptz not null default clock_timestamp(),
  edited boolean not null default false, removed boolean not null default false,
  pinned boolean not null default false, system boolean not null default false,
  reply bigint references vm_private.posts(seq)
);
create index posts_by_author on vm_private.posts(author,sent desc);
create index posts_by_room on vm_private.posts(room,seq desc);
create table vm_private.copies (
  person text, message bigint references vm_private.posts on delete cascade,
  seen boolean not null default false, starred boolean not null default false,
  archived boolean not null default false, trash boolean not null default false,
  primary key(person,message)
);
create index copies_message on vm_private.copies(message);
create table vm_private.reactions (
  person text, message bigint, emoji text check(length(emoji) between 1 and 16),
  primary key(person,message,emoji),
  foreign key(person,message) references vm_private.copies on delete cascade
);
create table vm_private.drafts (
  id uuid primary key default gen_random_uuid(), person text not null, payload jsonb not null,
  updated timestamptz not null default now()
);
create table vm_private.comms_log (
  account uuid not null, person text not null, action text not null,
  room uuid, target text, message bigint, created timestamptz not null default clock_timestamp()
);
create index comms_rate on vm_private.comms_log(account,created);
create table vm_private.alerts (
  id bigint generated always as identity primary key, person text not null, body text not null, created timestamptz default now()
);

-- Só o serviço de upload, após validação binária, registra objetos do bucket privado.
create table public.vm_mail_files (
  id uuid primary key, person text not null, account uuid not null,
  mime text not null, filename text not null, created timestamptz default now()
);
alter table public.vm_mail_files enable row level security;
revoke all on public.vm_mail_files from public,anon,authenticated;
grant insert,select,delete on public.vm_mail_files to service_role;
do $$ declare t text; begin
  foreach t in array array['speakers','rooms','members','invites','posts','copies','reactions','drafts','comms_log','alerts'] loop
    execute format('alter table vm_private.%I enable row level security',t);
  end loop;
end $$;

-- Instantâneo dos destinatários por mensagem. Entrada não copia o passado.
create function vm_private.deliver(mid bigint) returns void language sql set search_path=vm_private,pg_temp as $$
  insert into copies(person,message,seen)
  select dest,seq,dest=author from posts p cross join lateral unnest(
    case when room is null then array_append(recipients,author)
    else array(select person from members where members.room=p.room) end) dest
  where seq=mid on conflict do nothing
$$;

create function vm_private.event(r uuid, who text, label text) returns void language plpgsql set search_path=vm_private,pg_temp as $$
declare mid bigint;
begin
  insert into posts(room,author,body,system) values(r,who,label,true) returning seq into mid;
  perform deliver(mid);
end $$;

create function vm_private.contacts(realm uuid,staff boolean,player uuid)
returns table(id text,name text,path text) language sql stable set search_path=vm_private,pg_temp as $$
  select 'p:'||c.id,coalesce(nullif(c.name,''),'Personagem sem nome'),null::text
  from public.characters c where c.chronicle_id=realm and c.status<>'archived'
    and (staff or c.id=player or (visible_pc(player,realm) and visible_pc(c.id,realm)))
  union all
  select 'n:'||n.id,n.name,n.portrait_path from public.npcs n
    where n.chronicle_id=realm and n.status='published' and (staff or visible_pc(player,realm))
  union all
  select 's:'||s.alias,'Narração',null from speakers s join public.chronicle_memberships m on s.account=m.user_id
    where m.chronicle_id=realm and m.role in ('admin','storyteller') and staff
$$;

-- Sinal sem conteúdo, acessível apenas a quem controla a identidade.
create table public.vm_comm_updates(person text primary key, changed timestamptz not null);
alter table public.vm_comm_updates enable row level security;
revoke all on public.vm_comm_updates from public,anon,authenticated;
grant select on public.vm_comm_updates to authenticated;
create function vm_private.can_watch(who text) returns boolean
language sql stable security definer set search_path=vm_private,pg_temp as $$
  select case left(who,2)
    when 'p:' then owns(substr(who,3)::uuid,c.id)
    when 'n:' then operates(substr(who,3)::uuid,c.id)
    when 's:' then exists(select from speakers s join public.chronicle_memberships m on m.user_id=s.account
      where s.account=auth.uid() and who='s:'||s.alias and m.chronicle_id=c.id and m.role in ('admin','storyteller'))
    else false end from public.chronicles c where c.slug='vermillion'
$$;
grant execute on function vm_private.can_watch(text) to authenticated;
create policy comm_watch on public.vm_comm_updates for select to authenticated using (vm_private.can_watch(person));
do $$ begin
  if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.vm_comm_updates;
  end if;
end $$;
create function vm_private.signal(channels text[]) returns void language sql set search_path=vm_private,pg_temp as $$
  insert into public.vm_comm_updates(person,changed)
    select channel,statement_timestamp() from (select distinct unnest(channels) channel) t
    where channel is not null order by channel
    on conflict(person) do update set changed=excluded.changed
$$;

create function public.vm_communications(op text,p jsonb)
returns jsonb language plpgsql security definer set search_path=vm_private,pg_temp as $$
declare
  u uuid:=auth.uid(); realm uuid:=(select id from public.chronicles where slug='vermillion');
  role_name text:=(select role::text from public.chronicle_memberships where user_id=u and chronicle_id=realm);
  staff boolean:=coalesce(role_name in ('admin','storyteller'),false);
  me text:=p->>'actor'; pc uuid; recipient text; target text:=p->>'target';
  rid uuid:=(p->>'room')::uuid; mid bigint:=(p->>'id')::bigint; did uuid:=(p->>'draft')::uuid;
  reply_id bigint:=(p->>'reply')::bigint; fid uuid:=(p->>'file')::uuid;
  txt text:=coalesce(p->>'body',''); subj text:=coalesce(p->>'subject','');
  dest text[]:=array(select distinct jsonb_array_elements_text(p->'to'));
  media uuid[]:=array(select jsonb_array_elements_text(p->'files')::uuid);
  flag boolean:=coalesce((p->>'value')::boolean,false);
  partner text; convo uuid:=gen_random_uuid(); item posts%rowtype; group_row rooms%rowtype;
  member members%rowtype; result jsonb;
begin
  if u is null or realm is null or op is null or p is null then raise insufficient_privilege; end if;
  if op='identities' and staff then
    insert into speakers(account) values(u) on conflict do nothing;
    return (select jsonb_agg(to_jsonb(c)||jsonb_build_object('count',
      (select count(*) from invites where person=c.id)+(select count(*) from alerts where person=c.id)+
      (select count(*) from copies k join posts m on m.seq=k.message left join members b on b.room=m.room and b.person=k.person
        where k.person=c.id and not k.seen and not k.trash and not k.archived and not m.removed and not coalesce(b.muted,false))
      ) order by c.name) from contacts(realm,true,null) c
      where c.id='s:'||(select alias from speakers where account=u)
        or case when left(c.id,2)='n:' then operates(substr(c.id,3)::uuid,realm) else false end);
  end if;
  if me is null or me !~ '^[pns]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise insufficient_privilege;
  elsif left(me,2)='p:' then
    pc:=substr(me,3)::uuid;
    if not owns(pc,realm) then raise insufficient_privilege; end if;
    staff:=false;
  elsif not staff or not (
    exists(select from speakers where account=u and me='s:'||alias)
    or case when left(me,2)='n:' then operates(substr(me,3)::uuid,realm) else false end
  ) then raise insufficient_privilege;
  end if;
  if op='directory' then return (select coalesce(jsonb_agg(c order by c.name),'[]') from contacts(realm,staff,pc) c); end if;
  if op='audit' and staff and role_name='admin' then
    return (select coalesce(jsonb_agg(a),'[]') from (
      select l.person,l.action,l.created,f.username,l.message,l.room,l.target from comms_log l
      join public.profiles f on f.id=l.account where left(l.person,2) in ('n:','s:')
      order by l.created desc limit 100) a);
  end if;
  if op='file' then
    if not (exists(select from copies c join posts m on c.message=m.seq where c.person=me and fid=any(m.files) and not m.removed)
      or exists(select from rooms r join members b on b.room=r.id where b.person=me and r.photo=fid)
      or exists(select from public.vm_mail_files f where f.id=fid and f.account=u and f.person=me)) then raise insufficient_privilege; end if;
    return (select jsonb_build_object('mime',mime,'name',filename) from public.vm_mail_files where id=fid);
  end if;
  if op in ('counts','list') then
    select jsonb_build_object(
      'email',count(*) filter(where m.room is null and not c.archived),
      'sms',count(*) filter(where m.room is not null and not b.muted),
      'alerts',(select count(*) from alerts where person=me),
      'invites',(select count(*) from invites where person=me)
    ) into result from copies c join posts m on c.message=m.seq left join members b on b.room=m.room and b.person=me
    where c.person=me and not c.seen and not c.trash and not m.removed;
    if op='counts' then return result; end if;
    return result||jsonb_build_object(
      'drafts',(select coalesce(jsonb_agg(payload||jsonb_build_object('draft',id,'sent',updated) order by updated desc),'[]') from drafts where person=me),
      'notices',(select coalesce(jsonb_agg(body order by created desc),'[]') from alerts where person=me),
      'requests',(select coalesce(jsonb_agg(jsonb_build_object('room',r.id,'title',r.title,'from',i.invited_by)),'[]')
        from invites i join rooms r on r.id=i.room where i.person=me),
      'mail',(select coalesce(jsonb_agg(x order by x.seq desc),'[]') from (
        select m.seq,m.author,m.subject,m.sent,m.recipients,m.thread,left(m.body,115) as body,cardinality(m.files)>0 attached,
        c.seen,c.starred,c.archived,c.trash from copies c join posts m on c.message=m.seq
        where c.person=me and m.room is null and (nullif(p->>'search','') is null or
          position(lower(p->>'search') in lower(m.subject||' '||m.body))>0 or
          exists(select from contacts(realm,staff,pc) d where (d.id=m.author or d.id=any(m.recipients))
            and position(lower(p->>'search') in lower(d.name))>0))
        order by m.seq desc limit greatest(1,coalesce((p->>'limit')::int,80))) x),
      'rooms',(select coalesce(jsonb_agg(x order by x.pinned desc,x.sent desc nulls last),'[]') from (
        select r.id,r.title,r.description,r.photo,r.created,r.locked,r.open_add,r.open_edit,r.pair is null as grouped,
          b.admin,b.muted,b.archived,b.pinned,last_msg.sent,last_msg.author,last_msg.body,
          (select count(*) from copies c join posts m on m.seq=c.message where c.person=me and m.room=r.id and not c.seen and not m.removed) unread,
          (select jsonb_agg(jsonb_build_object('id',person,'admin',admin,'typing',typing_until>clock_timestamp())) from members where room=r.id) people
        from members b join rooms r on r.id=b.room left join lateral (
          select m.sent,m.author,case when m.removed then 'Mensagem removida' else left(m.body,90) end body
          from posts m join copies c on c.message=m.seq and c.person=me where m.room=r.id order by m.seq desc limit 1
        ) last_msg on true where b.person=me
      ) x));
  end if;
  if op='history' then
    return (select coalesce(jsonb_agg(x order by x.seq),'[]') from (
      select m.seq,m.author,m.body,m.subject,m.recipients,m.sent,m.edited,m.removed,m.system,m.pinned,c.starred,c.seen,c.archived,c.trash,
      case when exists(select from copies z where z.message=m.reply and z.person=me) then m.reply end reply,
      (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',filename,'mime',mime)),'[]') from public.vm_mail_files where id=any(m.files)) files,
      (select coalesce(jsonb_agg(jsonb_build_object('person',person,'emoji',emoji)),'[]') from reactions where message=m.seq) reactions,
      m.author=me and exists(select from copies k where k.message=m.seq and k.person<>me and k.seen) as receipt
      from posts m join copies c on c.message=m.seq and c.person=me
      where (m.room=rid or (m.room is null and m.thread=(p->>'thread')::uuid))
        and (p->>'before' is null or m.seq<(p->>'before')::bigint)
        and (not (p ? 'filter') or case p->>'filter' when 'pins' then m.pinned when 'media' then cardinality(m.files)>0 else false end)
      order by m.seq desc limit greatest(1,coalesce((p->>'limit')::int,40))) x);
  end if;

  if op='dismiss' then delete from alerts where person=me;return 'true'; end if;
  if op='read' then
    update copies c set seen=true from posts m where c.person=me and c.message=m.seq and not c.seen and m.seq<=mid
      and (m.room=rid or (m.room is null and m.thread=(p->>'thread')::uuid));
    if found and rid is not null then perform signal(array(select person from members where room=rid));end if;
    return 'true';
  end if;
  if op='typing' then
    update members set typing_until=case when flag then clock_timestamp()+interval '6 seconds' end where room=rid and person=me;
    if not found then raise insufficient_privilege; end if;
    perform signal(array(select person from members where room=rid and person<>me));
    return 'true';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,73));
  if (select count(*) from comms_log where account=u and created>now()-interval '1 minute')>=90
    or (op in ('email','sms','group','add','upload') and
       (select count(*) from comms_log where account=u and action in ('email','sms','group','add','upload') and created>now()-interval '1 minute')>=36)
    then raise exception 'Limite de envios'; end if;
  if op not in ('email','sms','group','draft','discard','star','seen','archive','trash','upload','accept','reject','add','remove','leave',
    'promote','configure','mute','pinRoom','archiveRoom','pin','reaction','edit','delete') then raise insufficient_privilege; end if;
  if op not in ('add','remove','promote') then target:=null; end if;
  if op in ('email','group','draft','add','configure','sms') then
    if cardinality(dest)>50 or cardinality(media)>5 or length(txt)>16000 or length(subj)>200 then raise exception 'Limite excedido';end if;
    if op='add' then dest:=array[target]; end if;
    foreach recipient in array dest loop
      if recipient is null or recipient=me or not (exists(select from contacts(realm,staff,pc) where id=recipient)
        or (op in ('email','draft') and left(recipient,2)='s:' and exists(
          select from copies c join posts m on m.seq=c.message where c.person=me and m.seq=reply_id and m.room is null and m.author=recipient)))
      then raise insufficient_privilege;end if;
    end loop;
    if exists(select from unnest(media) f where not exists(select from public.vm_mail_files a where a.id=f and a.account=u and a.person=me))
      then raise insufficient_privilege; end if;
    if fid is not null and not exists(select from public.vm_mail_files where id=fid and person=me and account=u and mime like 'image/%')
      then raise insufficient_privilege;end if;
  end if;
  if op in ('draft','email','discard') and did is not null then
    delete from drafts where id=did and person=me;
    if not found then raise insufficient_privilege; end if;
  end if;
  if op='draft' then
    insert into comms_log(account,person,action) values(u,me,op);
    insert into drafts(id,person,payload) values(coalesce(did,gen_random_uuid()),me,
      jsonb_build_object('to',dest,'subject',subj,'body',txt,'files',media,'reply',reply_id)) returning id into did;
    return to_jsonb(did);
  elsif op='discard' then return 'true';
  end if;
  if op in ('email','sms') and btrim(txt)='' and cardinality(media)=0 then raise exception 'Mensagem vazia';end if;
  if op='email' then
    if exists(select from posts m where m.author=me and m.room is null and m.subject=subj and m.body=txt
        and m.files=media and m.recipients @> dest and dest @> m.recipients and m.reply is not distinct from reply_id
        and m.sent>clock_timestamp()-interval '2 seconds') then raise exception 'Envio duplicado';end if;
    if cardinality(dest)=0 or btrim(subj)='' then raise exception 'Informe destinatários e assunto';end if;
    if reply_id is not null then
      select m.thread into convo from posts m join copies c on c.message=m.seq
        where m.seq=reply_id and m.room is null and c.person=me;
      if not found then raise insufficient_privilege;end if;
    end if;
    insert into posts(thread,author,recipients,subject,body,files,reply)
      values(convo,me,dest,subj,txt,media,reply_id) returning seq into mid;
    perform deliver(mid);
    result:=to_jsonb(convo);
  elsif op in ('star','seen','archive','trash') then
    update copies c set starred=case when op='star' then flag else starred end,
      seen=case when op='seen' then flag else seen end, archived=case when op='archive' then flag else archived end,
      trash=case when op='trash' then flag else trash end
      where c.person=me and message=mid and exists(select from posts where seq=mid and room is null);
    if not found then raise insufficient_privilege;end if;
  elsif op='group' then
    if not staff and not visible_pc(pc,realm) then raise insufficient_privilege; end if;
    insert into rooms(title,description,photo) values(btrim(p->>'title'),coalesce(p->>'description',''),fid) returning id into rid;
    insert into members(room,person,admin) values(rid,me,true);
    foreach recipient in array dest loop insert into invites values(rid,recipient,me,now());end loop;
    perform event(rid,me,'Grupo criado');
    result:=to_jsonb(rid);
  elsif op='upload' then
    result:='true';
  else
    if rid is null and op='sms' then
      if cardinality(dest)<>1 then raise insufficient_privilege;end if;
      partner:=least(me,dest[1])||'/'||greatest(me,dest[1]);
      insert into rooms(pair,title) values(partner,'Mensagens privadas')
        on conflict(pair) do update set title=excluded.title returning id into rid;
      insert into members(room,person) values(rid,me),(rid,dest[1]) on conflict do nothing;
    end if;
    select * into group_row from rooms where id=rid for update;
    if not found then raise insufficient_privilege;end if;
    select * into member from members where room=rid and person=me;
    if op in ('accept','reject') then
      delete from invites where room=rid and person=me;
      if not found or group_row.pair is not null then raise insufficient_privilege;end if;
      if op='accept' then
        if not staff and not visible_pc(pc,realm) then raise insufficient_privilege;end if;
        insert into members(room,person) values(rid,me);
        perform event(rid,me,'Entrou no grupo');
      end if;
    elsif member.person is null then raise insufficient_privilege;
    elsif op='sms' then
      if not staff and group_row.pair is not null and exists(
        select from members b where b.room=rid and b.person<>me and left(b.person,2)<>'s:'
        and not exists(select from contacts(realm,staff,pc) d where d.id=b.person)
      ) then raise insufficient_privilege;end if;
      if group_row.locked and not member.admin then raise insufficient_privilege; end if;
      if reply_id is not null and not exists(select from posts m join copies c on c.message=m.seq
        where m.seq=reply_id and c.person=me and m.room=rid and not m.removed) then raise insufficient_privilege; end if;
      if exists(select from posts m where m.author=me and m.room=rid and m.body=txt and m.files=media
          and m.reply is not distinct from reply_id and m.sent>clock_timestamp()-interval '2 seconds')
        then raise exception 'Envio duplicado';end if;
      insert into posts(room,author,body,files,reply) values(rid,me,txt,media,reply_id) returning seq into mid;
      perform deliver(mid);
      update members set typing_until=null where person=me and room=rid;
      if group_row.pair is null then
        insert into alerts(person,body)
          select b.person,'Menção em '||group_row.title from members b join contacts(realm,staff,pc) d on d.id=b.person
          where b.room=rid and b.person<>me and not b.muted and position(lower('@'||d.name) in lower(txt))>0;
      end if;
      result:=to_jsonb(rid);
    elsif op in ('mute','pinRoom','archiveRoom') then
      update members set muted=case when op='mute' then flag else muted end,
        pinned=case when op='pinRoom' then flag else pinned end,
        archived=case when op='archiveRoom' then flag else archived end where room=rid and person=me;
    elsif op in ('pin','edit','delete','reaction') then
      select m.* into item from posts m join copies c on c.message=m.seq
        where c.person=me and m.seq=mid and m.room=rid and not m.removed and not m.system;
      if not found then raise insufficient_privilege;end if;
      if op='reaction' then
        if txt !~ '^[0-9#*]️?⃣$' and txt collate "C" !~ '^[🀀-🫿☀-➿©®‼⁉™ℹ↔-⏿⬀-⯿⭐︎️‍♀♂〰〽㊗㊙]+$' then raise exception 'Emoji inválido'; end if;
        delete from reactions where person=me and message=mid and emoji=txt;
        if not found then insert into reactions values(me,mid,txt);end if;
      elsif op='pin' then
        if group_row.pair is null and not member.admin then raise insufficient_privilege; end if;
        update posts set pinned=flag where seq=mid;
      elsif item.author<>me then raise insufficient_privilege;
      elsif op='edit' and btrim(txt)<>'' then update posts set body=txt,edited=true where seq=mid;
      elsif op='delete' then
        update posts set removed=true,body='',files='{}',pinned=false,reply=null where seq=mid;
        delete from reactions where message=mid;
      else raise insufficient_privilege;end if;
    elsif group_row.pair is not null then raise insufficient_privilege;
    elsif op='configure' and (member.admin or group_row.open_edit) then
      update rooms set title=btrim(p->>'title'),description=coalesce(p->>'description',''),photo=case when p ? 'file' then fid else photo end,
        locked=case when member.admin then coalesce((p->>'locked')::boolean,locked) else locked end,
        open_add=case when member.admin then coalesce((p->>'open_add')::boolean,open_add) else open_add end,
        open_edit=case when member.admin then coalesce((p->>'open_edit')::boolean,open_edit) else open_edit end where id=rid;
      perform event(rid,me,'Atualizou as informações do grupo');
    elsif op='add' and (member.admin or group_row.open_add) then
      if exists(select from members where room=rid and person=target) then raise insufficient_privilege;end if;
      insert into invites values(rid,target,me,now());
    elsif op in ('promote','remove','leave') and (member.admin or op='leave') then
      if op='leave' then target:=me;end if;
      if not exists(select from members where room=rid and person=target) then raise insufficient_privilege;end if;
      if not (op='promote' and flag) and not exists(select from members where room=rid and admin and person<>target)
        and exists(select from members where room=rid and person=target and admin)
        and (op='promote' or exists(select from members where room=rid and person<>target))
        then raise exception 'Promova outro administrador antes de sair';end if;
      if op='promote' then
        update members set admin=flag where room=rid and person=target;
        perform event(rid,target,case when flag then 'Agora administra o grupo' else 'Deixou a administração' end);
      else
        delete from members where room=rid and person=target;
        delete from copies c using posts m where m.seq=c.message and m.room=rid and c.person=target;
        delete from invites where room=rid and invited_by=target;
        if op='remove' then insert into alerts(person,body) values(target,'Você foi removido de '||group_row.title);end if;
        perform event(rid,target,case when op='leave' then 'Saiu do grupo' else 'Foi removido do grupo' end);
      end if;
    else raise insufficient_privilege; end if;
  end if;
  if op='email' then perform signal(dest||me);
  elsif op='group' then perform signal(dest||me);
  elsif op in ('reaction','pin','edit','delete') then perform signal(array(select person from copies where message=mid));
  elsif op in ('sms','accept','configure','remove','leave','promote','add') then
    perform signal(array(select person from members where room=rid)||
      case when op in ('remove','leave','add') then array[target] else '{}'::text[] end);
  end if;
  insert into comms_log(account,person,action,room,target,message) values(u,me,op,rid,target,mid);
  return coalesce(result,'true'::jsonb);
end $$;
revoke all on function public.vm_communications(text,jsonb) from public,anon;
grant execute on function public.vm_communications(text,jsonb) to authenticated;
