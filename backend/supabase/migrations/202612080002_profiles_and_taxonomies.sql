-- 0002_profiles_and_taxonomies.sql
-- Student profiles, skills/interests catalogs, projects, and OAuth/email signup trigger

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null,
  avatar_url text,
  headline text,
  bio text,
  college_affiliation text not null default 'PES College of Engineering, Mandya',
  degree_program public.degree_program not null default 'BE',
  department text not null default 'CSE',
  academic_year smallint not null default 1 check (academic_year between 1 and 4),
  semester smallint not null default 1 check (semester between 1 and 8),
  role public.user_role not null default 'student',
  is_mentor boolean not null default false,
  mentor_capacity smallint not null default 3 check (mentor_capacity between 1 and 10),
  mentor_headline text,
  availability_note text,
  visibility public.profile_visibility not null default 'campus',
  github_url text,
  linkedin_url text,
  portfolio_url text,
  other_links jsonb not null default '[]'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  onboarding_completed boolean not null default false,
  is_suspended boolean not null default false,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_department_year on public.profiles (department, academic_year) where onboarding_completed = true;
create index idx_profiles_is_mentor on public.profiles (is_mentor) where is_mentor = true and onboarding_completed = true;
create index idx_profiles_visibility on public.profiles (visibility);
create index idx_profiles_search_vector on public.profiles using gin (search_vector);
create index idx_profiles_full_name_trgm on public.profiles using gin (full_name extensions.gin_trgm_ops);
create index idx_profiles_username_trgm on public.profiles using gin (username extensions.gin_trgm_ops);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.update_profiles_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.full_name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.username, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.department, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.headline, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.mentor_headline, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.bio, '')), 'C');
  return new;
end;
$$;

create trigger trg_profiles_search_vector
  before insert or update of full_name, username, department, headline, mentor_headline, bio
  on public.profiles
  for each row execute function public.update_profiles_search_vector();

-- Curated skills & interests catalogs
create table public.skills_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text unique not null,
  category text not null,
  created_at timestamptz not null default now()
);

create index idx_skills_catalog_category on public.skills_catalog (category);
create index idx_skills_catalog_name_trgm on public.skills_catalog using gin (name extensions.gin_trgm_ops);

create table public.profile_skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills_catalog(id) on delete cascade,
  intent public.skill_intent not null,
  proficiency smallint not null default 3 check (proficiency between 1 and 5),
  created_at timestamptz not null default now(),
  unique (profile_id, skill_id, intent)
);

create index idx_profile_skills_profile_id on public.profile_skills (profile_id);
create index idx_profile_skills_skill_intent on public.profile_skills (skill_id, intent);

create table public.interests_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text unique not null,
  created_at timestamptz not null default now()
);

create table public.profile_interests (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  interest_id uuid not null references public.interests_catalog(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, interest_id)
);

create index idx_profile_interests_interest_id on public.profile_interests (interest_id);

-- Student portfolio projects
create table public.profile_projects (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  tech_stack text[] not null default '{}',
  repo_url text,
  demo_url text,
  highlight boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profile_projects_profile_id on public.profile_projects (profile_id);

create trigger trg_profile_projects_updated_at
  before update on public.profile_projects
  for each row execute function public.set_updated_at();

-- Auto-provision profile on auth.users signup (Email, Google OAuth, GitHub OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  extracted_name text;
  extracted_avatar text;
  extracted_github text;
  base_slug text;
  final_username text;
begin
  extracted_name := coalesce(
    nullif(trim(raw_meta ->> 'full_name'), ''),
    nullif(trim(raw_meta ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'PESCE Student'
  );

  extracted_avatar := coalesce(
    nullif(trim(raw_meta ->> 'avatar_url'), ''),
    nullif(trim(raw_meta ->> 'picture'), '')
  );

  if nullif(trim(raw_meta ->> 'user_name'), '') is not null then
    extracted_github := 'https://github.com/' || trim(raw_meta ->> 'user_name');
  else
    extracted_github := null;
  end if;

  base_slug := regexp_replace(
    lower(coalesce(nullif(trim(raw_meta ->> 'user_name'), ''), extracted_name)),
    '[^a-z0-9]+',
    '-',
    'g'
  );
  base_slug := trim(both '-' from base_slug);
  if base_slug = '' then
    base_slug := 'student';
  end if;

  final_username := left(base_slug, 24) || '-' || substr(replace(new.id::text, '-', ''), 1, 6);

  insert into public.profiles (
    id,
    username,
    full_name,
    avatar_url,
    github_url,
    onboarding_completed
  )
  values (
    new.id,
    final_username,
    extracted_name,
    extracted_avatar,
    extracted_github,
    false
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
