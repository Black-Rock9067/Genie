-- Adds the "image" output type (caption + generated picture) and a public bucket for the pictures.
-- Run before deploying the backend that can generate it.
alter table public.outputs drop constraint if exists outputs_type_check;
alter table public.outputs add constraint outputs_type_check check (type in ('summary', 'notes', 'post', 'blog', 'image'));

insert into storage.buckets (id, name, public) values ('post-images', 'post-images', true)
on conflict (id) do update set public = true;
