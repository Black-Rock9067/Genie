-- One page of the signed-in user's library, with filters, sorting and tab counts done in the database.
-- security invoker: row-level security applies, and the user_id filters use the indexes.
-- Run before deploying the frontend that calls it.
create or replace function public.library_page(
  p_tab text default 'all',
  p_query text default '',
  p_since timestamptz default null,
  p_sort text default 'recent',
  p_page integer default 1,
  p_size integer default 9
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with mine as (
    select u.video_id, u.created_at, v.title, v.duration_seconds,
      array(select o.type from outputs o where o.video_id = u.video_id order by o.type) as outputs,
      (select count(*) from chats c where c.user_id = u.user_id and c.video_id = u.video_id) as chat_count
    from usage u join videos v on v.video_id = u.video_id
    where u.user_id = auth.uid()
  ),
  tagged as (
    select *, 'notes' = any(outputs) as has_notes, outputs && array['post', 'blog'] as has_post from mine
  ),
  matched as (
    select * from tagged
    where (p_tab <> 'notes' or has_notes)
      and (p_tab <> 'posts' or has_post)
      and (p_tab <> 'conversations' or chat_count > 0)
      and (p_since is null or created_at >= p_since)
      and strpos(lower(title), lower(trim(coalesce(p_query, '')))) > 0
  ),
  paging as (
    select total, size, least(greatest(coalesce(p_page, 1), 1), greatest(ceil(total::numeric / size), 1))::int as page
    from (select count(*) as total, least(greatest(coalesce(p_size, 9), 1), 50) as size from matched) t
  ),
  ordered as (
    select *, row_number() over (order by
      case when p_sort = 'oldest' then created_at end asc,
      case when p_sort = 'title' then lower(title) end asc,
      case when p_sort = 'length' then duration_seconds end desc,
      created_at desc, video_id) as n
    from matched
  )
  select jsonb_build_object(
    'total', p.total,
    'page', p.page,
    'counts', (select jsonb_build_object(
      'all', count(*),
      'notes', count(*) filter (where has_notes),
      'posts', count(*) filter (where has_post),
      'conversations', count(*) filter (where chat_count > 0)) from tagged),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'videoId', o.video_id, 'title', o.title, 'durationSeconds', o.duration_seconds,
        'createdAt', o.created_at, 'outputs', o.outputs, 'chatCount', o.chat_count) order by o.n)
      from ordered o where o.n > (p.page - 1) * p.size and o.n <= p.page * p.size), '[]'::jsonb)
  )
  from paging p;
$$;

revoke all on function public.library_page(text, text, timestamptz, text, integer, integer) from public, anon;
grant execute on function public.library_page(text, text, timestamptz, text, integer, integer) to authenticated;
