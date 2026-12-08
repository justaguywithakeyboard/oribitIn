-- rls_smoke_test.sql
-- Manual verification checks for Orbitin RLS, anonymous masking, and blocks.
-- Execute in Supabase SQL Editor or via psql after migrations + seed.

begin;

-- 1. Verify anonymous post masking: Sneha (u4) posted p2 anonymously;
-- Rohan (u3) querying get_community_posts must see author_id = NULL and 'Anonymous PESCE Student'.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);

do $$
declare
  masked_author uuid;
  masked_name text;
begin
  select author_id, author_full_name
  into masked_author, masked_name
  from public.get_community_posts(null, 'career_guidance', null, 'latest', 10, 0)
  where is_anonymous = true
  limit 1;

  if masked_author is not null then
    raise exception 'FAIL: Anonymous post leaked author_id %', masked_author;
  end if;
  if masked_name <> 'Anonymous PESCE Student' then
    raise exception 'FAIL: Unexpected anonymous display name %', masked_name;
  end if;
end
$$;

-- 2. Verify moderator (Aarav u1) retains audit visibility on anonymous posts
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
declare
  mod_visible_author uuid;
begin
  select author_id
  into mod_visible_author
  from public.get_community_posts(null, 'career_guidance', null, 'latest', 10, 0)
  where is_anonymous = true
  limit 1;

  if mod_visible_author is null then
    raise exception 'FAIL: Moderator should see author_id for moderation audit';
  end if;
end
$$;

rollback;
