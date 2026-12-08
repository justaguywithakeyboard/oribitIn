-- 0003_mentorship.sql
-- Mentorship requests and active/past mentorship connections

create table public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  mentee_id uuid not null references public.profiles(id) on delete cascade,
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  topics text[] not null default '{}',
  status public.request_status not null default 'pending',
  response_note text,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint chk_mentorship_not_self check (mentee_id <> mentor_id)
);

create index idx_mentorship_requests_mentee on public.mentorship_requests (mentee_id, status, created_at desc);
create index idx_mentorship_requests_mentor on public.mentorship_requests (mentor_id, status, created_at desc);
create unique index uq_mentorship_pending_pair
  on public.mentorship_requests (mentee_id, mentor_id)
  where status = 'pending';

create table public.mentorship_connections (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  mentee_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid references public.mentorship_requests(id) on delete set null,
  focus_areas text[] not null default '{}',
  status public.mentorship_status not null default 'active',
  ended_by uuid references public.profiles(id) on delete set null,
  end_reason text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint chk_connection_not_self check (mentor_id <> mentee_id)
);

create index idx_mentorship_connections_mentor on public.mentorship_connections (mentor_id, status);
create index idx_mentorship_connections_mentee on public.mentorship_connections (mentee_id, status);
create unique index uq_mentorship_active_pair
  on public.mentorship_connections (mentor_id, mentee_id)
  where status = 'active';
