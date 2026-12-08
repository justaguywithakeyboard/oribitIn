-- 0006_messaging_and_notifications.sql
-- 1:1 direct messages, team discussions, O(1) unread counters, and notifications

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  type public.conversation_type not null,
  team_id uuid unique references public.teams(id) on delete cascade,
  direct_key text unique,
  title text,
  last_message_at timestamptz,
  last_message_preview text,
  created_at timestamptz not null default now()
);

create index idx_conversations_last_message on public.conversations (last_message_at desc nulls last);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  unread_count integer not null default 0,
  is_muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

create index idx_conv_participants_profile on public.conversation_participants (profile_id, unread_count);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  attachments jsonb not null default '[]'::jsonb,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

create index idx_messages_conversation_created on public.messages (conversation_id, created_at desc);
create index idx_messages_sender on public.messages (sender_id);

-- Automatically provision a team conversation when a team is created
create or replace function public.handle_new_team_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv_id uuid;
begin
  insert into public.conversations (type, team_id, title)
  values ('team', new.id, new.title)
  on conflict (team_id) do nothing
  returning id into conv_id;

  if conv_id is not null then
    insert into public.conversation_participants (conversation_id, profile_id)
    values (conv_id, new.leader_id)
    on conflict (conversation_id, profile_id) do nothing;
  end if;

  return new;
end;
$$;

create trigger trg_teams_create_conversation
  after insert on public.teams
  for each row execute function public.handle_new_team_conversation();

-- Sync team_members into team conversation_participants
create or replace function public.sync_team_member_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv_id uuid;
begin
  if tg_op = 'INSERT' then
    select id into conv_id from public.conversations where team_id = new.team_id;
    if conv_id is not null then
      insert into public.conversation_participants (conversation_id, profile_id)
      values (conv_id, new.profile_id)
      on conflict (conversation_id, profile_id) do nothing;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    select id into conv_id from public.conversations where team_id = old.team_id;
    if conv_id is not null then
      delete from public.conversation_participants
      where conversation_id = conv_id and profile_id = old.profile_id;
    end if;
    return old;
  end if;
  return null;
end;
$$;

create trigger trg_team_members_sync_chat
  after insert or delete on public.team_members
  for each row execute function public.sync_team_member_conversation();

-- Update conversation preview & unread counters on new message
create or replace function public.handle_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  preview text;
begin
  preview := left(regexp_replace(coalesce(new.body, ''), '\s+', ' ', 'g'), 120);
  if preview = '' and jsonb_array_length(coalesce(new.attachments, '[]'::jsonb)) > 0 then
    preview := 'Sent an attachment';
  end if;

  update public.conversations
  set
    last_message_at = new.created_at,
    last_message_preview = preview
  where id = new.conversation_id;

  update public.conversation_participants
  set unread_count = unread_count + 1
  where conversation_id = new.conversation_id
    and profile_id <> new.sender_id;

  update public.conversation_participants
  set last_read_at = new.created_at, unread_count = 0
  where conversation_id = new.conversation_id
    and profile_id = new.sender_id;

  return new;
end;
$$;

create trigger trg_messages_after_insert
  after insert on public.messages
  for each row execute function public.handle_new_message();

-- Notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null,
  title text not null,
  body text,
  href text not null,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_recipient_created on public.notifications (recipient_id, created_at desc);
create index idx_notifications_unread on public.notifications (recipient_id, created_at desc) where is_read = false;

-- Enable Supabase Realtime publication for live messages, conversation previews, and notifications
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.conversations;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.notifications;
    exception when duplicate_object then null;
    end;
  end if;
end
$$;
