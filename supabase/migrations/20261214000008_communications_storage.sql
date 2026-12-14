insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('vm-correspondence','vm-correspondence',false,4194304,array['image/webp','video/mp4','video/webm','application/pdf']);
-- Sem políticas públicas. Somente o servidor acessa objetos após autorização por identidade.
