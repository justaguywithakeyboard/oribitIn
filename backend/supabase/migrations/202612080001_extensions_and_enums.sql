-- 0001_extensions_and_enums.sql
-- Core PostgreSQL extensions and domain enums for Orbitin (PESCE Mandya)

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'degree_program') then
    create type public.degree_program as enum (
      'BE',
      'BTech',
      'MTech',
      'MCA',
      'MBA',
      'MSc',
      'PhD'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'profile_visibility') then
    create type public.profile_visibility as enum (
      'campus',
      'connections',
      'hidden'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'skill_intent') then
    create type public.skill_intent as enum (
      'has',
      'teach',
      'learn'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'request_status') then
    create type public.request_status as enum (
      'pending',
      'accepted',
      'rejected',
      'cancelled'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'mentorship_status') then
    create type public.mentorship_status as enum (
      'active',
      'ended'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'team_category') then
    create type public.team_category as enum (
      'hackathon',
      'competitive_programming',
      'software_project',
      'hardware_project',
      'study_group',
      'open_source',
      'other'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'recruitment_status') then
    create type public.recruitment_status as enum (
      'open',
      'paused',
      'filled',
      'closed'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'post_category') then
    create type public.post_category as enum (
      'programming',
      'academics',
      'placements',
      'internships',
      'hackathons',
      'career_guidance',
      'open_source',
      'general'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'resource_type') then
    create type public.resource_type as enum (
      'tutorial',
      'course',
      'documentation',
      'notes',
      'roadmap',
      'interview_experience',
      'project_idea',
      'reference'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'conversation_type') then
    create type public.conversation_type as enum (
      'direct',
      'team'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'report_target_type') then
    create type public.report_target_type as enum (
      'profile',
      'post',
      'comment',
      'team',
      'teammate_listing',
      'resource',
      'message'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type public.report_status as enum (
      'open',
      'reviewing',
      'resolved',
      'dismissed'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum (
      'student',
      'moderator',
      'admin'
    );
  end if;
end
$$;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
