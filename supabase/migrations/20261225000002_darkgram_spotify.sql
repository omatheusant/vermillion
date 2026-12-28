-- Mesmo acesso da bio. A URL de reprodução é montada pela aplicação.
alter table public.social_profiles add column spotify_track_id text
  check (spotify_track_id ~ '^[A-Za-z0-9]{22}$');
grant update (spotify_track_id) on public.social_profiles to authenticated;
