-- Guided lessons: timed transcripts, lesson cache and per-user progress. Run after 0002_credits.sql,
-- and before deploying the backend that writes videos.segments.
-- (Copied from the live database's "lessons" migration of 8 Dec 2026 so the repo can rebuild it.)

alter table public.videos add column segments jsonb;

create table public.lessons (
  video_id text not null references public.videos(video_id) on delete cascade,
  position integer not null check (position >= 1),
  title text not null,
  description text not null,
  start_seconds integer not null,
  end_seconds integer not null,
  content text,       -- null until a student first opens the lesson
  questions jsonb,
  primary key (video_id, position)
);

create table public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  position integer not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, video_id, position),
  foreign key (video_id, position) references public.lessons(video_id, position) on delete cascade
);

alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;

create policy "lessons: read if used" on public.lessons
  for select to authenticated
  using (exists (select 1 from public.usage u where u.video_id = lessons.video_id and u.user_id = auth.uid()));

create policy "lesson_progress: read own" on public.lesson_progress
  for select to authenticated using (user_id = auth.uid());
