-- 0004_teamup.sql
-- Team opportunities, team members, join requests, and personal "Looking for Teammates" listings

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  leader_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text unique not null,
  description text not null,
  category public.team_category not null,
  required_skills text[] not null default '{}',
  preferred_experience text,
  open_roles jsonb not null default '[]'::jsonb,
  max_members smallint not null default 4 check (max_members between 2 and 20),
  recruitment_status public.recruitment_status not null default 'open',
  target_years smallint[] not null default '{}',
  cross_department_open boolean not null default true,
  project_links jsonb not null default '[]'::jsonb,
  event_deadline date,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_teams_leader_id on public.teams (leader_id);
create index idx_teams_category_status on public.teams (category, recruitment_status, created_at desc);
create index idx_teams_required_skills on public.teams using gin (required_skills);
create index idx_teams_search_vector on public.teams using gin (search_vector);
create index idx_teams_title_trgm on public.teams using gin (title extensions.gin_trgm_ops);

create trigger trg_teams_updated_at
  before update on public.teams
  for each row execute function public.set_updated_at();

create or replace function public.update_teams_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.required_skills, ' '), '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.preferred_experience, '')), 'C');
  return new;
end;
$$;

create trigger trg_teams_search_vector
  before insert or update of title, description, required_skills, preferred_experience
  on public.teams
  for each row execute function public.update_teams_search_vector();

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null default 'Member',
  is_leader boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (team_id, profile_id)
);

create index idx_team_members_team_id on public.team_members (team_id);
create index idx_team_members_profile_id on public.team_members (profile_id);

-- Ensure team leader is automatically added to team_members on team creation
create or replace function public.handle_new_team_leader()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.team_members (team_id, profile_id, role_title, is_leader)
  values (new.id, new.leader_id, 'Team Lead', true)
  on conflict (team_id, profile_id) do nothing;
  return new;
end;
$$;

create trigger trg_teams_add_leader
  after insert on public.teams
  for each row execute function public.handle_new_team_leader();

create table public.team_join_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  desired_role text,
  message text not null,
  relevant_links text[] not null default '{}',
  status public.request_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index idx_team_join_requests_team on public.team_join_requests (team_id, status, created_at desc);
create index idx_team_join_requests_applicant on public.team_join_requests (applicant_id, status, created_at desc);
create unique index uq_team_pending_application
  on public.team_join_requests (team_id, applicant_id)
  where status = 'pending';

create table public.teammate_listings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  headline text not null,
  bio text not null,
  preferred_categories public.team_category[] not null default '{}',
  skills text[] not null default '{}',
  preferred_roles text[] not null default '{}',
  availability text,
  is_active boolean not null default true,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_teammate_listings_profile on public.teammate_listings (profile_id);
create index idx_teammate_listings_active on public.teammate_listings (is_active, created_at desc);
create index idx_teammate_listings_skills on public.teammate_listings using gin (skills);
create index idx_teammate_listings_search_vector on public.teammate_listings using gin (search_vector);

create trigger trg_teammate_listings_updated_at
  before update on public.teammate_listings
  for each row execute function public.set_updated_at();

create or replace function public.update_teammate_listings_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.headline, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.skills, ' '), '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.preferred_roles, ' '), '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.bio, '')), 'C');
  return new;
end;
$$;

create trigger trg_teammate_listings_search_vector
  before insert or update of headline, bio, skills, preferred_roles
  on public.teammate_listings
  for each row execute function public.update_teammate_listings_search_vector();
