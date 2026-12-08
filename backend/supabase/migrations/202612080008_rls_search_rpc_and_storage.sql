-- 0008_rls_search_rpc_and_storage.sql
-- Row-Level Security, anonymous masking views, FTS/trigram search RPCs, chat helpers, and Storage policies

-- Helper: check if viewer shares an active/past mentorship, team, or conversation with target
create or replace function public.shares_connection_with(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.mentorship_connections
      where (mentor_id = a and mentee_id = b)
         or (mentor_id = b and mentee_id = a)
    )
    or exists (
      select 1
      from public.team_members tm1
      join public.team_members tm2 on tm1.team_id = tm2.team_id
      where tm1.profile_id = a and tm2.profile_id = b
    )
    or exists (
      select 1
      from public.conversation_participants cp1
      join public.conversation_participants cp2 on cp1.conversation_id = cp2.conversation_id
      where cp1.profile_id = a and cp2.profile_id = b
    );
$$;

-- Helper: check if viewer is a participant of a conversation
create or replace function public.is_conversation_participant(p_conversation_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_participants
    where conversation_id = p_conversation_id
      and profile_id = p_user_id
  );
$$;

-- ==========================================
-- 1. ENABLE RLS ON ALL TABLES
-- ==========================================
alter table public.profiles enable row level security;
alter table public.skills_catalog enable row level security;
alter table public.profile_skills enable row level security;
alter table public.interests_catalog enable row level security;
alter table public.profile_interests enable row level security;
alter table public.profile_projects enable row level security;
alter table public.mentorship_requests enable row level security;
alter table public.mentorship_connections enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_join_requests enable row level security;
alter table public.teammate_listings enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_votes enable row level security;
alter table public.learning_resources enable row level security;
alter table public.resource_bookmarks enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.user_blocks enable row level security;
alter table public.content_reports enable row level security;

-- ==========================================
-- 2. PROFILES & TAXONOMY POLICIES
-- ==========================================
create policy "Profiles viewable by campus respecting visibility and blocks"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
    or (
      not is_suspended
      and not public.is_blocked_between(id, (select auth.uid()))
      and (
        visibility = 'campus'
        or (
          visibility in ('connections', 'hidden')
          and public.shares_connection_with(id, (select auth.uid()))
        )
      )
    )
  );

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Users can update own profile or moderators can moderate"
  on public.profiles for update
  to authenticated
  using (
    id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  )
  with check (
    id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  );

create policy "Skills catalog readable by all"
  on public.skills_catalog for select
  to authenticated, anon
  using (true);

create policy "Interests catalog readable by all"
  on public.interests_catalog for select
  to authenticated, anon
  using (true);

create policy "Profile skills readable if profile visible"
  on public.profile_skills for select
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = profile_id)
  );

create policy "Users manage own profile skills"
  on public.profile_skills for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy "Profile interests readable if profile visible"
  on public.profile_interests for select
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = profile_id)
  );

create policy "Users manage own profile interests"
  on public.profile_interests for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy "Profile projects readable if profile visible"
  on public.profile_projects for select
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = profile_id)
  );

create policy "Users manage own profile projects"
  on public.profile_projects for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- ==========================================
-- 3. MENTORSHIP POLICIES
-- ==========================================
create policy "Participants view own mentorship requests"
  on public.mentorship_requests for select
  to authenticated
  using (
    mentee_id = (select auth.uid())
    or mentor_id = (select auth.uid())
  );

create policy "Mentees create mentorship requests if not blocked"
  on public.mentorship_requests for insert
  to authenticated
  with check (
    mentee_id = (select auth.uid())
    and mentee_id <> mentor_id
    and not public.is_blocked_between(mentee_id, mentor_id)
  );

create policy "Participants update mentorship requests"
  on public.mentorship_requests for update
  to authenticated
  using (
    mentee_id = (select auth.uid())
    or mentor_id = (select auth.uid())
  )
  with check (
    mentee_id = (select auth.uid())
    or mentor_id = (select auth.uid())
  );

create policy "Participants view own mentorship connections"
  on public.mentorship_connections for select
  to authenticated
  using (
    mentor_id = (select auth.uid())
    or mentee_id = (select auth.uid())
  );

create policy "Mentors create connection when accepting"
  on public.mentorship_connections for insert
  to authenticated
  with check (
    (mentor_id = (select auth.uid()) or mentee_id = (select auth.uid()))
    and not public.is_blocked_between(mentor_id, mentee_id)
  );

create policy "Either participant can update or end mentorship connection"
  on public.mentorship_connections for update
  to authenticated
  using (
    mentor_id = (select auth.uid())
    or mentee_id = (select auth.uid())
  )
  with check (
    mentor_id = (select auth.uid())
    or mentee_id = (select auth.uid())
  );

-- ==========================================
-- 4. TEAMUP POLICIES
-- ==========================================
create policy "Teams readable by authenticated users if leader not blocked"
  on public.teams for select
  to authenticated
  using (
    leader_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
    or not public.is_blocked_between(leader_id, (select auth.uid()))
  );

create policy "Authenticated students can create teams"
  on public.teams for insert
  to authenticated
  with check (leader_id = (select auth.uid()));

create policy "Team leaders or moderators can update teams"
  on public.teams for update
  to authenticated
  using (
    leader_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  )
  with check (
    leader_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  );

create policy "Team leaders can delete teams"
  on public.teams for delete
  to authenticated
  using (leader_id = (select auth.uid()));

create policy "Team members readable for visible teams"
  on public.team_members for select
  to authenticated
  using (
    exists (select 1 from public.teams t where t.id = team_id)
  );

create policy "Team leaders manage team members"
  on public.team_members for insert
  to authenticated
  with check (
    exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = (select auth.uid())
    )
  );

create policy "Team leaders or member self can remove membership"
  on public.team_members for delete
  to authenticated
  using (
    profile_id = (select auth.uid())
    or exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = (select auth.uid())
    )
  );

create policy "Applicants and team leaders view join requests"
  on public.team_join_requests for select
  to authenticated
  using (
    applicant_id = (select auth.uid())
    or exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = (select auth.uid())
    )
  );

create policy "Applicants submit team join requests if not blocked"
  on public.team_join_requests for insert
  to authenticated
  with check (
    applicant_id = (select auth.uid())
    and exists (
      select 1 from public.teams t
      where t.id = team_id
        and t.leader_id <> (select auth.uid())
        and t.recruitment_status = 'open'
        and not public.is_blocked_between(t.leader_id, (select auth.uid()))
    )
  );

create policy "Applicants or team leaders update join requests"
  on public.team_join_requests for update
  to authenticated
  using (
    applicant_id = (select auth.uid())
    or exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = (select auth.uid())
    )
  );

create policy "Teammate listings readable if active and not blocked"
  on public.teammate_listings for select
  to authenticated
  using (
    profile_id = (select auth.uid())
    or (
      is_active = true
      and not public.is_blocked_between(profile_id, (select auth.uid()))
    )
  );

create policy "Users manage own teammate listings"
  on public.teammate_listings for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- ==========================================
-- 5. COMMUNITY & RESOURCES POLICIES
-- ==========================================
-- Direct table SELECT hides author identity for anonymous posts from non-authors/non-moderators;
-- anonymous posts are served via community_posts_public view & search_community_posts RPC.
create policy "Non-anonymous community posts readable directly"
  on public.community_posts for select
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
    or (
      not is_hidden
      and not is_anonymous
      and not public.is_blocked_between(author_id, (select auth.uid()))
    )
  );

create policy "Users create community posts"
  on public.community_posts for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "Authors or moderators update community posts"
  on public.community_posts for update
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  )
  with check (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  );

create policy "Authors delete own community posts"
  on public.community_posts for delete
  to authenticated
  using (author_id = (select auth.uid()));

create policy "Non-anonymous community comments readable directly"
  on public.community_comments for select
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
    or (
      not is_hidden
      and not is_anonymous
      and not public.is_blocked_between(author_id, (select auth.uid()))
    )
  );

create policy "Users create community comments"
  on public.community_comments for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "Authors or moderators update community comments"
  on public.community_comments for update
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  );

create policy "Authors delete own community comments"
  on public.community_comments for delete
  to authenticated
  using (author_id = (select auth.uid()));

create policy "Votes readable by authenticated users"
  on public.community_votes for select
  to authenticated
  using (true);

create policy "Users manage own votes"
  on public.community_votes for insert
  to authenticated
  with check (profile_id = (select auth.uid()));

create policy "Users remove own votes"
  on public.community_votes for delete
  to authenticated
  using (profile_id = (select auth.uid()));

create policy "Learning resources readable when visible and not blocked"
  on public.learning_resources for select
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
    or (
      not is_hidden
      and not public.is_blocked_between(author_id, (select auth.uid()))
    )
  );

create policy "Users create learning resources"
  on public.learning_resources for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "Authors or moderators update learning resources"
  on public.learning_resources for update
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  );

create policy "Authors delete own learning resources"
  on public.learning_resources for delete
  to authenticated
  using (author_id = (select auth.uid()));

create policy "Users view and manage own resource bookmarks"
  on public.resource_bookmarks for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- ==========================================
-- 6. MESSAGING & NOTIFICATIONS POLICIES
-- ==========================================
create policy "Participants view conversations"
  on public.conversations for select
  to authenticated
  using (
    public.is_conversation_participant(id, (select auth.uid()))
  );

create policy "Participants view conversation memberships"
  on public.conversation_participants for select
  to authenticated
  using (
    public.is_conversation_participant(conversation_id, (select auth.uid()))
  );

create policy "Users update own participant read state"
  on public.conversation_participants for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy "Participants view messages"
  on public.messages for select
  to authenticated
  using (
    public.is_conversation_participant(conversation_id, (select auth.uid()))
    and not public.is_blocked_between(sender_id, (select auth.uid()))
  );

create policy "Participants send messages when not blocked"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_conversation_participant(conversation_id, (select auth.uid()))
  );

create policy "Senders soft-delete or edit own messages"
  on public.messages for update
  to authenticated
  using (sender_id = (select auth.uid()))
  with check (sender_id = (select auth.uid()));

create policy "Recipients view own notifications"
  on public.notifications for select
  to authenticated
  using (recipient_id = (select auth.uid()));

create policy "Authenticated users trigger notifications for valid actors"
  on public.notifications for insert
  to authenticated
  with check (
    actor_id = (select auth.uid())
    and not public.is_blocked_between(recipient_id, (select auth.uid()))
  );

create policy "Recipients update own notifications"
  on public.notifications for update
  to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

-- ==========================================
-- 7. SAFETY & MODERATION POLICIES
-- ==========================================
create policy "Users view own blocks"
  on public.user_blocks for select
  to authenticated
  using (blocker_id = (select auth.uid()));

create policy "Users create and remove own blocks"
  on public.user_blocks for insert
  to authenticated
  with check (blocker_id = (select auth.uid()) and blocker_id <> blocked_id);

create policy "Users delete own blocks"
  on public.user_blocks for delete
  to authenticated
  using (blocker_id = (select auth.uid()));

create policy "Reporters view own reports and moderators view all"
  on public.content_reports for select
  to authenticated
  using (
    reporter_id = (select auth.uid())
    or public.is_moderator_or_admin((select auth.uid()))
  );

create policy "Users create content reports"
  on public.content_reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "Moderators update content reports"
  on public.content_reports for update
  to authenticated
  using (public.is_moderator_or_admin((select auth.uid())))
  with check (public.is_moderator_or_admin((select auth.uid())));

-- ==========================================
-- 8. ANONYMOUS-SAFE COMMUNITY RPCs & SEARCH RPCs
-- ==========================================
create or replace function public.get_community_posts(
  p_search text default null,
  p_category public.post_category default null,
  p_tag text default null,
  p_sort text default 'latest',
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  title text,
  body text,
  category public.post_category,
  tags text[],
  is_anonymous boolean,
  is_pinned boolean,
  upvotes_count integer,
  comments_count integer,
  created_at timestamptz,
  updated_at timestamptz,
  author_id uuid,
  author_username text,
  author_full_name text,
  author_avatar_url text,
  author_department text,
  author_academic_year smallint,
  is_own_post boolean,
  viewer_has_upvoted boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (select auth.uid() as uid)
  select
    cp.id,
    cp.title,
    cp.body,
    cp.category,
    cp.tags,
    cp.is_anonymous,
    cp.is_pinned,
    cp.upvotes_count,
    cp.comments_count,
    cp.created_at,
    cp.updated_at,
    case
      when cp.is_anonymous and cp.author_id <> v.uid and not public.is_moderator_or_admin(v.uid)
        then null
      else cp.author_id
    end as author_id,
    case
      when cp.is_anonymous then null
      else p.username
    end as author_username,
    case
      when cp.is_anonymous then 'Anonymous PESCE Student'
      else p.full_name
    end as author_full_name,
    case
      when cp.is_anonymous then null
      else p.avatar_url
    end as author_avatar_url,
    case
      when cp.is_anonymous then null
      else p.department
    end as author_department,
    case
      when cp.is_anonymous then null::smallint
      else p.academic_year
    end as author_academic_year,
    (cp.author_id = v.uid) as is_own_post,
    exists (
      select 1 from public.community_votes cv
      where cv.profile_id = v.uid
        and cv.target_type = 'post'
        and cv.target_id = cp.id
    ) as viewer_has_upvoted
  from public.community_posts cp
  join public.profiles p on p.id = cp.author_id
  cross join viewer v
  where cp.is_hidden = false
    and not public.is_blocked_between(cp.author_id, v.uid)
    and (p_category is null or cp.category = p_category)
    and (p_tag is null or p_tag = '' or p_tag = any(cp.tags))
    and (
      p_search is null
      or trim(p_search) = ''
      or cp.search_vector @@ websearch_to_tsquery('english', p_search)
      or cp.title ilike '%' || trim(p_search) || '%'
    )
    and (p_sort <> 'unanswered' or cp.comments_count = 0)
  order by
    cp.is_pinned desc,
    case when p_sort = 'top' then cp.upvotes_count else 0 end desc,
    cp.created_at desc
  limit greatest(1, least(p_limit, 50))
  offset greatest(0, p_offset);
$$;

create or replace function public.get_community_post_detail(p_post_id uuid)
returns table (
  id uuid,
  title text,
  body text,
  category public.post_category,
  tags text[],
  is_anonymous boolean,
  is_pinned boolean,
  is_hidden boolean,
  upvotes_count integer,
  comments_count integer,
  created_at timestamptz,
  updated_at timestamptz,
  author_id uuid,
  author_username text,
  author_full_name text,
  author_avatar_url text,
  author_department text,
  author_academic_year smallint,
  is_own_post boolean,
  viewer_has_upvoted boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (select auth.uid() as uid)
  select
    cp.id,
    cp.title,
    cp.body,
    cp.category,
    cp.tags,
    cp.is_anonymous,
    cp.is_pinned,
    cp.is_hidden,
    cp.upvotes_count,
    cp.comments_count,
    cp.created_at,
    cp.updated_at,
    case
      when cp.is_anonymous and cp.author_id <> v.uid and not public.is_moderator_or_admin(v.uid)
        then null
      else cp.author_id
    end as author_id,
    case when cp.is_anonymous then null else p.username end as author_username,
    case when cp.is_anonymous then 'Anonymous PESCE Student' else p.full_name end as author_full_name,
    case when cp.is_anonymous then null else p.avatar_url end as author_avatar_url,
    case when cp.is_anonymous then null else p.department end as author_department,
    case when cp.is_anonymous then null::smallint else p.academic_year end as author_academic_year,
    (cp.author_id = v.uid) as is_own_post,
    exists (
      select 1 from public.community_votes cv
      where cv.profile_id = v.uid and cv.target_type = 'post' and cv.target_id = cp.id
    ) as viewer_has_upvoted
  from public.community_posts cp
  join public.profiles p on p.id = cp.author_id
  cross join viewer v
  where cp.id = p_post_id
    and (
      cp.is_hidden = false
      or cp.author_id = v.uid
      or public.is_moderator_or_admin(v.uid)
    )
    and not public.is_blocked_between(cp.author_id, v.uid);
$$;

create or replace function public.get_community_comments(p_post_id uuid)
returns table (
  id uuid,
  post_id uuid,
  parent_comment_id uuid,
  body text,
  is_anonymous boolean,
  upvotes_count integer,
  created_at timestamptz,
  author_id uuid,
  author_username text,
  author_full_name text,
  author_avatar_url text,
  author_department text,
  author_academic_year smallint,
  is_own_comment boolean,
  viewer_has_upvoted boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (select auth.uid() as uid)
  select
    cc.id,
    cc.post_id,
    cc.parent_comment_id,
    cc.body,
    cc.is_anonymous,
    cc.upvotes_count,
    cc.created_at,
    case
      when cc.is_anonymous and cc.author_id <> v.uid and not public.is_moderator_or_admin(v.uid)
        then null
      else cc.author_id
    end as author_id,
    case when cc.is_anonymous then null else p.username end as author_username,
    case when cc.is_anonymous then 'Anonymous PESCE Student' else p.full_name end as author_full_name,
    case when cc.is_anonymous then null else p.avatar_url end as author_avatar_url,
    case when cc.is_anonymous then null else p.department end as author_department,
    case when cc.is_anonymous then null::smallint else p.academic_year end as author_academic_year,
    (cc.author_id = v.uid) as is_own_comment,
    exists (
      select 1 from public.community_votes cv
      where cv.profile_id = v.uid and cv.target_type = 'comment' and cv.target_id = cc.id
    ) as viewer_has_upvoted
  from public.community_comments cc
  join public.profiles p on p.id = cc.author_id
  cross join viewer v
  where cc.post_id = p_post_id
    and cc.is_hidden = false
    and not public.is_blocked_between(cc.author_id, v.uid)
  order by cc.created_at asc;
$$;

-- Faceted Profile Search RPC (used by /discover and /mentorship)
create or replace function public.search_profiles(
  p_search text default null,
  p_departments text[] default null,
  p_years smallint[] default null,
  p_skill_slugs text[] default null,
  p_only_mentors boolean default false,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  username text,
  full_name text,
  avatar_url text,
  headline text,
  degree_program public.degree_program,
  department text,
  academic_year smallint,
  semester smallint,
  is_mentor boolean,
  mentor_capacity smallint,
  mentor_headline text,
  availability_note text,
  relevance real
)
language sql
stable
security invoker
set search_path = ''
as $$
  with viewer as (select auth.uid() as uid)
  select
    p.id,
    p.username,
    p.full_name,
    p.avatar_url,
    p.headline,
    p.degree_program,
    p.department,
    p.academic_year,
    p.semester,
    p.is_mentor,
    p.mentor_capacity,
    p.mentor_headline,
    p.availability_note,
    case
      when p_search is not null and trim(p_search) <> '' then
        coalesce(ts_rank(p.search_vector, websearch_to_tsquery('english', p_search)), 0)::real
        + extensions.similarity(p.full_name, trim(p_search))
      else 1.0::real
    end as relevance
  from public.profiles p
  cross join viewer v
  where p.onboarding_completed = true
    and p.is_suspended = false
    and p.visibility = 'campus'
    and p.id <> v.uid
    and not public.is_blocked_between(p.id, v.uid)
    and (not p_only_mentors or p.is_mentor = true)
    and (p_departments is null or cardinality(p_departments) = 0 or p.department = any(p_departments))
    and (p_years is null or cardinality(p_years) = 0 or p.academic_year = any(p_years))
    and (
      p_skill_slugs is null
      or cardinality(p_skill_slugs) = 0
      or exists (
        select 1
        from public.profile_skills ps
        join public.skills_catalog sc on sc.id = ps.skill_id
        where ps.profile_id = p.id
          and sc.slug = any(p_skill_slugs)
      )
    )
    and (
      p_search is null
      or trim(p_search) = ''
      or p.search_vector @@ websearch_to_tsquery('english', p_search)
      or p.full_name ilike '%' || trim(p_search) || '%'
      or p.username ilike '%' || trim(p_search) || '%'
      or exists (
        select 1
        from public.profile_skills ps
        join public.skills_catalog sc on sc.id = ps.skill_id
        where ps.profile_id = p.id
          and sc.name ilike '%' || trim(p_search) || '%'
      )
    )
  order by relevance desc, p.updated_at desc
  limit greatest(1, least(p_limit, 50))
  offset greatest(0, p_offset);
$$;

-- Faceted Team Search RPC
create or replace function public.search_teams(
  p_search text default null,
  p_categories public.team_category[] default null,
  p_skills text[] default null,
  p_only_open boolean default true,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  leader_id uuid,
  title text,
  slug text,
  description text,
  category public.team_category,
  required_skills text[],
  preferred_experience text,
  open_roles jsonb,
  max_members smallint,
  recruitment_status public.recruitment_status,
  target_years smallint[],
  cross_department_open boolean,
  event_deadline date,
  created_at timestamptz,
  member_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    t.id,
    t.leader_id,
    t.title,
    t.slug,
    t.description,
    t.category,
    t.required_skills,
    t.preferred_experience,
    t.open_roles,
    t.max_members,
    t.recruitment_status,
    t.target_years,
    t.cross_department_open,
    t.event_deadline,
    t.created_at,
    (select count(*) from public.team_members tm where tm.team_id = t.id) as member_count
  from public.teams t
  where (not p_only_open or t.recruitment_status = 'open')
    and (p_categories is null or cardinality(p_categories) = 0 or t.category = any(p_categories))
    and (p_skills is null or cardinality(p_skills) = 0 or t.required_skills && p_skills)
    and (
      p_search is null
      or trim(p_search) = ''
      or t.search_vector @@ websearch_to_tsquery('english', p_search)
      or t.title ilike '%' || trim(p_search) || '%'
    )
  order by t.created_at desc
  limit greatest(1, least(p_limit, 50))
  offset greatest(0, p_offset);
$$;

-- Faceted Teammate Listings Search RPC
create or replace function public.search_teammate_listings(
  p_search text default null,
  p_categories public.team_category[] default null,
  p_skills text[] default null,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  profile_id uuid,
  headline text,
  bio text,
  preferred_categories public.team_category[],
  skills text[],
  preferred_roles text[],
  availability text,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with viewer as (select auth.uid() as uid)
  select
    tl.id,
    tl.profile_id,
    tl.headline,
    tl.bio,
    tl.preferred_categories,
    tl.skills,
    tl.preferred_roles,
    tl.availability,
    tl.created_at
  from public.teammate_listings tl
  cross join viewer v
  where tl.is_active = true
    and not public.is_blocked_between(tl.profile_id, v.uid)
    and (p_categories is null or cardinality(p_categories) = 0 or tl.preferred_categories && p_categories)
    and (p_skills is null or cardinality(p_skills) = 0 or tl.skills && p_skills)
    and (
      p_search is null
      or trim(p_search) = ''
      or tl.search_vector @@ websearch_to_tsquery('english', p_search)
      or tl.headline ilike '%' || trim(p_search) || '%'
    )
  order by tl.created_at desc
  limit greatest(1, least(p_limit, 50))
  offset greatest(0, p_offset);
$$;

-- Faceted Learning Resources Search RPC
create or replace function public.search_learning_resources(
  p_search text default null,
  p_types public.resource_type[] default null,
  p_category text default null,
  p_difficulty text default null,
  p_only_bookmarked boolean default false,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  author_id uuid,
  title text,
  description text,
  resource_type public.resource_type,
  category text,
  tags text[],
  external_url text,
  attachment_path text,
  content_markdown text,
  difficulty text,
  department_relevance text[],
  bookmarks_count integer,
  created_at timestamptz,
  viewer_has_bookmarked boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with viewer as (select auth.uid() as uid)
  select
    lr.id,
    lr.author_id,
    lr.title,
    lr.description,
    lr.resource_type,
    lr.category,
    lr.tags,
    lr.external_url,
    lr.attachment_path,
    lr.content_markdown,
    lr.difficulty,
    lr.department_relevance,
    lr.bookmarks_count,
    lr.created_at,
    exists (
      select 1 from public.resource_bookmarks rb
      where rb.profile_id = v.uid and rb.resource_id = lr.id
    ) as viewer_has_bookmarked
  from public.learning_resources lr
  cross join viewer v
  where lr.is_hidden = false
    and not public.is_blocked_between(lr.author_id, v.uid)
    and (p_types is null or cardinality(p_types) = 0 or lr.resource_type = any(p_types))
    and (p_category is null or trim(p_category) = '' or lr.category = p_category)
    and (p_difficulty is null or trim(p_difficulty) = '' or lr.difficulty = p_difficulty)
    and (
      not p_only_bookmarked
      or exists (
        select 1 from public.resource_bookmarks rb
        where rb.profile_id = v.uid and rb.resource_id = lr.id
      )
    )
    and (
      p_search is null
      or trim(p_search) = ''
      or lr.search_vector @@ websearch_to_tsquery('english', p_search)
      or lr.title ilike '%' || trim(p_search) || '%'
    )
  order by lr.bookmarks_count desc, lr.created_at desc
  limit greatest(1, least(p_limit, 50))
  offset greatest(0, p_offset);
$$;

-- Direct Messaging Helper RPCs
create or replace function public.get_or_create_direct_conversation(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_key text;
  v_conv_id uuid;
begin
  if v_me is null then
    raise exception 'Not authenticated';
  end if;
  if v_me = p_other_user_id then
    raise exception 'Cannot start a direct conversation with yourself';
  end if;
  if public.is_blocked_between(v_me, p_other_user_id) then
    raise exception 'Messaging is unavailable due to block settings';
  end if;

  if v_me::text < p_other_user_id::text then
    v_key := v_me::text || ':' || p_other_user_id::text;
  else
    v_key := p_other_user_id::text || ':' || v_me::text;
  end if;

  select id into v_conv_id
  from public.conversations
  where direct_key = v_key;

  if v_conv_id is null then
    insert into public.conversations (type, direct_key)
    values ('direct', v_key)
    on conflict (direct_key) do update set direct_key = excluded.direct_key
    returning id into v_conv_id;

    insert into public.conversation_participants (conversation_id, profile_id)
    values (v_conv_id, v_me), (v_conv_id, p_other_user_id)
    on conflict (conversation_id, profile_id) do nothing;
  end if;

  return v_conv_id;
end;
$$;

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversation_participants
  set unread_count = 0, last_read_at = now()
  where conversation_id = p_conversation_id
    and profile_id = auth.uid();
end;
$$;

-- ==========================================
-- 9. SUPABASE STORAGE BUCKETS & POLICIES
-- ==========================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'resource-files',
    'resource-files',
    false,
    15728640,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/markdown', 'text/plain']
  ),
  (
    'chat-attachments',
    'chat-attachments',
    false,
    10485760,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'application/zip']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Avatars bucket policies
create policy "Avatars public read"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

create policy "Users upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Resource files bucket policies (folder: <uid>/<filename>)
create policy "Authenticated users read resource files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'resource-files');

create policy "Users upload own resource files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resource-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete own resource files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resource-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Chat attachments bucket policies (folder: <conversation_id>/<uid>/<filename>)
create policy "Conversation participants read chat attachments"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid, (select auth.uid()))
  );

create policy "Conversation participants upload own chat attachments"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid, (select auth.uid()))
  );

create policy "Users delete own chat attachments"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
