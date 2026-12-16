-- Contrato mínimo das tabelas já existentes, somente em memória.
create role authenticated;
create role service_role;
create role anon;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
create table profiles(id uuid primary key,username text);
create table chronicles(id uuid primary key,slug text);
create table chronicle_memberships(chronicle_id uuid,user_id uuid,role text);
create table characters(id uuid primary key,chronicle_id uuid,owner_id uuid,name text,status text,visibility text);
create view public_characters as select * from characters where status='published' and visibility='public';
create table npcs(id uuid primary key,chronicle_id uuid,name text,status text,portrait_path text,
  summary text,role text,domain text,npc_group text);

create function is_chronicle_staff(uuid) returns boolean language sql as $$select false$$;
create function set_updated_at() returns trigger language plpgsql as $$begin return new; end$$;
