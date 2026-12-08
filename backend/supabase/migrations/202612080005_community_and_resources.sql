-- 0005_community_and_resources.sql
-- Community Q&A, comments, upvotes, learning resources, and bookmarks

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category public.post_category not null,
  tags text[] not null default '{}',
  is_anonymous boolean not null default false,
  is_pinned boolean not null default false,
  is_hidden boolean not null default false,
  upvotes_count integer not null default 0,
  comments_count integer not null default 0,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_community_posts_author on public.community_posts (author_id);
create index idx_community_posts_category_created on public.community_posts (category, created_at desc) where is_hidden = false;
create index idx_community_posts_upvotes on public.community_posts (upvotes_count desc, created_at desc) where is_hidden = false;
create index idx_community_posts_tags on public.community_posts using gin (tags);
create index idx_community_posts_search_vector on public.community_posts using gin (search_vector);

create trigger trg_community_posts_updated_at
  before update on public.community_posts
  for each row execute function public.set_updated_at();

create or replace function public.update_community_posts_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.tags, ' '), '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.body, '')), 'B');
  return new;
end;
$$;

create trigger trg_community_posts_search_vector
  before insert or update of title, body, tags
  on public.community_posts
  for each row execute function public.update_community_posts_search_vector();

create table public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_comment_id uuid references public.community_comments(id) on delete cascade,
  body text not null,
  is_anonymous boolean not null default false,
  is_hidden boolean not null default false,
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_community_comments_post_id on public.community_comments (post_id, created_at asc);
create index idx_community_comments_author on public.community_comments (author_id);
create index idx_community_comments_parent on public.community_comments (parent_comment_id);

create trigger trg_community_comments_updated_at
  before update on public.community_comments
  for each row execute function public.set_updated_at();

-- Maintain comments_count on community_posts
create or replace function public.sync_post_comments_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_post_id uuid;
begin
  target_post_id := coalesce(new.post_id, old.post_id);
  update public.community_posts
  set comments_count = (
    select count(*)::integer
    from public.community_comments
    where post_id = target_post_id and is_hidden = false
  )
  where id = target_post_id;
  return null;
end;
$$;

create trigger trg_community_comments_count
  after insert or update of is_hidden or delete on public.community_comments
  for each row execute function public.sync_post_comments_count();

create table public.community_votes (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id uuid not null,
  value smallint not null default 1 check (value = 1),
  created_at timestamptz not null default now(),
  primary key (profile_id, target_type, target_id)
);

create index idx_community_votes_target on public.community_votes (target_type, target_id);

create or replace function public.sync_vote_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type text;
  v_id uuid;
begin
  v_type := coalesce(new.target_type, old.target_type);
  v_id := coalesce(new.target_id, old.target_id);

  if v_type = 'post' then
    update public.community_posts
    set upvotes_count = (
      select count(*)::integer
      from public.community_votes
      where target_type = 'post' and target_id = v_id
    )
    where id = v_id;
  elsif v_type = 'comment' then
    update public.community_comments
    set upvotes_count = (
      select count(*)::integer
      from public.community_votes
      where target_type = 'comment' and target_id = v_id
    )
    where id = v_id;
  end if;
  return null;
end;
$$;

create trigger trg_community_votes_count
  after insert or delete on public.community_votes
  for each row execute function public.sync_vote_counts();

-- Learning Resources
create table public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  resource_type public.resource_type not null,
  category text not null,
  tags text[] not null default '{}',
  external_url text,
  attachment_path text,
  content_markdown text,
  difficulty text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  department_relevance text[] not null default '{}',
  bookmarks_count integer not null default 0,
  is_hidden boolean not null default false,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_learning_resources_author on public.learning_resources (author_id);
create index idx_learning_resources_type_cat on public.learning_resources (resource_type, category, created_at desc) where is_hidden = false;
create index idx_learning_resources_tags on public.learning_resources using gin (tags);
create index idx_learning_resources_depts on public.learning_resources using gin (department_relevance);
create index idx_learning_resources_search_vector on public.learning_resources using gin (search_vector);

create trigger trg_learning_resources_updated_at
  before update on public.learning_resources
  for each row execute function public.set_updated_at();

create or replace function public.update_learning_resources_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.tags, ' '), '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.category, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.content_markdown, '')), 'C');
  return new;
end;
$$;

create trigger trg_learning_resources_search_vector
  before insert or update of title, description, tags, category, content_markdown
  on public.learning_resources
  for each row execute function public.update_learning_resources_search_vector();

create table public.resource_bookmarks (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  resource_id uuid not null references public.learning_resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, resource_id)
);

create index idx_resource_bookmarks_resource on public.resource_bookmarks (resource_id);

create or replace function public.sync_resource_bookmarks_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res_id uuid;
begin
  v_res_id := coalesce(new.resource_id, old.resource_id);
  update public.learning_resources
  set bookmarks_count = (
    select count(*)::integer
    from public.resource_bookmarks
    where resource_id = v_res_id
  )
  where id = v_res_id;
  return null;
end;
$$;

create trigger trg_resource_bookmarks_count
  after insert or delete on public.resource_bookmarks
  for each row execute function public.sync_resource_bookmarks_count();
