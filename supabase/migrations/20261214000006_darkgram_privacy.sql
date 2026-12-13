-- O cabeçalho indica uma identidade, nunca concede permissão por si só.
alter table social_profiles add column is_private boolean not null default false;
alter table social_stories add column close_only boolean not null default false;
create table social_requests (
  requester uuid references social_profiles on delete cascade,
  recipient uuid references social_profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key(requester,recipient), check(requester <> recipient)
);
create table social_close_friends (
  owner_id uuid not null, member_id uuid not null,
  primary key(owner_id,member_id),
  foreign key(member_id,owner_id) references social_follows(follower_id,followed_id) on delete cascade
);
alter table social_requests enable row level security;
alter table social_close_friends enable row level security;

create function dg_actor() returns uuid language sql stable security definer set search_path=public,pg_temp as $$
  select id from social_profiles
  where id = nullif(current_setting('request.headers',true)::json->>'x-darkgram-profile','')::uuid
    and can_act_as_profile(id) and is_chronicle_member(chronicle_id)
$$;
create policy request_parties on social_requests for select using ((select dg_actor()) in (requester,recipient));
create policy close_owner on social_close_friends for select using (owner_id=(select dg_actor()));
grant select on social_requests,social_close_friends to authenticated;

create function dg_allowed(author uuid, restricted boolean default false) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from social_profiles p where p.id=author and is_chronicle_member(p.chronicle_id)
   and (p.id=dg_actor() or (
     (not p.is_private or exists(select 1 from social_follows where followed_id=p.id and follower_id=dg_actor()))
     and (not restricted or exists(select 1 from social_close_friends where owner_id=p.id and member_id=dg_actor()))
   )))
$$;
create function dg_post_count(author uuid) returns bigint language sql stable security definer set search_path=public,pg_temp as $$
 select count(*) from social_posts where profile_id=author and is_chronicle_member(chronicle_id)
$$;

-- Apenas as funções transacionais podem estabelecer seguidores ou pedidos.
alter policy social_follows_insert on social_follows with check (false);
alter policy social_follows_delete on social_follows using (false);
create function dg_change(op text,target uuid default null, members uuid[] default '{}')
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
 me uuid:=dg_actor();
 c uuid;
 priv boolean;
 r uuid;
begin
 if me is null then raise exception 'Perfil indisponível'; end if;
 select chronicle_id into c from social_profiles where id=me;
 -- Serializa pedidos e a mudança de privacidade do destinatário.
 select is_private into priv from social_profiles where id=case when op in ('follow','cancel') then target else me end for update;
 if op in ('follow','cancel','accept','reject','remove') and
    (target=me or not exists(select 1 from social_profiles where id=target and chronicle_id=c))
 then raise exception 'Perfil inválido'; end if;
 if op='follow' then
   if exists(select 1 from social_follows where follower_id=me and followed_id=target) then return; end if;
   if priv then
     insert into social_requests(requester,recipient) values(me,target) on conflict do nothing;
     if found then insert into social_notifications(chronicle_id,recipient_profile_id,actor_profile_id,kind) values(c,target,me,'request'); end if;
   else
     insert into social_follows(chronicle_id,follower_id,followed_id) values(c,me,target) on conflict do nothing;
   end if;
 elsif op='cancel' then
   delete from social_requests where requester=me and recipient=target;
   delete from social_notifications where actor_profile_id=me and recipient_profile_id=target and kind='request';
   delete from social_follows where follower_id=me and followed_id=target;
 elsif op='remove' then
   delete from social_follows where follower_id=target and followed_id=me;
 elsif op='private' then
   update social_profiles set is_private=true where id=me;
 elsif op='friends' then
   delete from social_close_friends where owner_id=me;
   insert into social_close_friends select me, follower_id from social_follows where followed_id=me and follower_id=any(members);
 elsif op in ('accept','reject','public') then
   if op='public' then update social_profiles set is_private=false where id=me; end if;
   for r in delete from social_requests where recipient=me and (op='public' or requester=target) returning requester loop
     delete from social_notifications where actor_profile_id=r and recipient_profile_id=me and kind='request';
     if op<>'reject' then
       insert into social_follows(chronicle_id,follower_id,followed_id) values(c,r,me) on conflict do nothing;
       if found then insert into social_notifications(chronicle_id,recipient_profile_id,actor_profile_id,kind) values(c,r,me,'accepted'); end if;
     end if;
   end loop;
 else raise exception 'Operação inválida'; end if;
end $$;
revoke all on function dg_change(text,uuid,uuid[]) from public;
grant execute on function dg_change(text,uuid,uuid[]) to authenticated;

-- Somente a fila de denúncias abertas pode consultar um alvo restrito.
create function dg_review(c uuid,kind text,target uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select current_setting('request.headers',true)::json->>'x-darkgram-review'='reports'
 and is_chronicle_staff(c) and exists (
   select 1 from social_reports r where r.chronicle_id=c and r.status='open'
   and r.target_kind::text=kind and r.target_id=target)
$$;
alter policy social_posts_select on social_posts using (is_chronicle_member(chronicle_id) and (dg_allowed(profile_id) or dg_review(chronicle_id,'post',id)));
alter policy social_stories_select on social_stories using (
 is_chronicle_member(chronicle_id) and expires_at>now() and (dg_allowed(profile_id,close_only) or dg_review(chronicle_id,'story',id)));
alter policy social_story_views_insert on social_story_views with check (
 viewer_profile_id=dg_actor() and exists(select 1 from social_stories s where s.id=story_id and s.chronicle_id=social_story_views.chronicle_id));
create policy dg_views_scope on social_story_views as restrictive for select using (
 exists(select 1 from social_stories s where s.id=story_id));
create policy dg_notify_scope on social_notifications as restrictive for select using (
 recipient_profile_id=dg_actor() and (post_id is null or exists(select 1 from social_posts p where p.id=post_id)));
alter function darkgram_trending_tags(uuid,integer) security invoker;
do $$
declare t text;
begin
 foreach t in array array['social_likes','social_comments','social_photo_tags','social_post_tags','social_post_media'] loop
   if t='social_comments' then
     create policy dg_post_scope on social_comments as restrictive for select using (
       exists(select 1 from social_posts p where p.id=post_id) or dg_review(chronicle_id,'comment',id));
     continue;
   end if;
   execute format('create policy dg_post_scope on %I as restrictive for select using (exists (select 1 from social_posts p where p.id=post_id))',t);
 end loop;
 foreach t in array array['social_likes','social_comments'] loop
   execute format('create policy dg_write_scope on %I as restrictive for insert with check (profile_id=dg_actor() and exists (select 1 from social_posts p where p.id=post_id and p.chronicle_id=%I.chronicle_id))',t,t);
 end loop;
end $$;

-- Impede a troca do proprietário e o uso de mídias de outro perfil como avatar.
create function dg_profile_guard() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if tg_op='UPDATE' and (new.character_id,new.npc_id,new.chronicle_id,new.id) is distinct from
 (old.character_id,old.npc_id,old.chronicle_id,old.id) then raise exception 'Identidade imutável'; end if;
 if new.avatar_path is not null and (tg_op='INSERT' or new.avatar_path is distinct from old.avatar_path)
 and (split_part(new.avatar_path,'/',1)<>new.id::text or new.avatar_path !~ '^[a-f0-9-]+/avatar-[a-zA-Z0-9_-]+\.(png|webp|jpg|jpeg)$')
 then raise exception 'Avatar inválido'; end if;
 return new;
end $$;
create trigger dg_profile_guard before insert or update on social_profiles for each row execute function dg_profile_guard();
revoke update on social_profiles from authenticated,anon;
grant update(handle,display_name,bio,avatar_path,extra_followers,extra_following) on social_profiles to authenticated;
revoke update on social_posts from authenticated,anon;
grant update(caption,extra_likes) on social_posts to authenticated;
revoke update on social_notifications from authenticated,anon;
grant update(read_at) on social_notifications to authenticated;
alter policy social_storage_select on storage.objects using (
 bucket_id='social' and exists(select 1 from social_profiles sp where sp.id::text=split_part(name,'/',1)
 and is_chronicle_member(sp.chronicle_id) and (sp.avatar_path=storage.objects.name or can_act_as_profile(sp.id))));

-- Comprovante criado exclusivamente pelo servidor após ler e validar o arquivo.
create table social_upload_checks (
 path text primary key, object_id uuid not null, purpose text not null check(purpose in ('post','story')),
 checked_at timestamptz not null default now()
);
alter table social_upload_checks enable row level security;
revoke all on social_upload_checks from anon,authenticated;
grant insert,select,update,delete on social_upload_checks to service_role;

create function dg_consume_upload() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare author uuid; purpose_name text;
begin
 if tg_table_name='social_stories' then
   author:=new.profile_id; purpose_name:='story';
   new.created_at:=now(); new.expires_at:=now()+interval '24 hours';
 else
   select profile_id into author from social_posts where id=new.post_id;
   purpose_name:='post';
 end if;
 if author is distinct from dg_actor() or split_part(new.storage_path,'/',1)<>author::text then raise exception 'Perfil inválido'; end if;
 delete from social_upload_checks v using storage.objects o
 where v.path=new.storage_path and v.purpose=purpose_name and o.bucket_id='social' and o.name=v.path
 and o.id=v.object_id and v.checked_at>now()-interval '15 minutes';
 if not found then raise exception 'Upload não validado'; end if;
 return new;
end $$;
create trigger dg_validate_story before insert on social_stories for each row execute function dg_consume_upload();
create trigger dg_validate_post before insert on social_post_media for each row execute function dg_consume_upload();
create index social_media_path on social_post_media(storage_path);
create index social_story_path on social_stories(storage_path);
create index social_requests_recipient on social_requests(recipient);

-- Não reutilizar caminhos já publicados após exclusão de objetos.
create function dg_unused(path text) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from social_profiles where id::text=split_part(path,'/',1) and can_act_as_profile(id))
 and not exists(select 1 from social_post_media where storage_path=path)
 and not exists(select 1 from social_stories where storage_path=path)
$$;
create policy dg_new_file on storage.objects as restrictive for insert
with check (bucket_id <> 'social' or dg_unused(name));
