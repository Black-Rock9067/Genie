-- Adds the "blog" output type. Run before deploying the backend that can generate it.
alter table public.outputs drop constraint if exists outputs_type_check;
alter table public.outputs add constraint outputs_type_check check (type in ('summary', 'notes', 'post', 'blog'));
