-- DC Instructor: requests for 3D pictures the app does not have yet.
--
-- The browser can add a row and nothing else. Read them in the dashboard:
--   select lower(topic) as topic, count(*), max(created_at) as latest
--   from picture_requests group by 1 order by 2 desc;

create table if not exists picture_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  topic text not null check (char_length(topic) between 2 and 80),
  note text check (char_length(note) <= 300),
  status text not null default 'new' check (status in ('new', 'planned', 'done', 'declined'))
);

alter table picture_requests enable row level security;

revoke all on picture_requests from anon, authenticated;
grant insert (topic, note) on picture_requests to anon;

create policy "anon insert picture requests" on picture_requests
  for insert to anon with check (true);
