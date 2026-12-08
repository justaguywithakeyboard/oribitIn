-- 0010_anonymous_reply_notifications.sql
-- Automatically notify post / parent-comment authors on new community replies
-- without leaking actor_id when the reply itself is anonymous.

create or replace function public.notify_on_community_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post_author uuid;
  v_post_title text;
  v_parent_author uuid;
  v_actor_id uuid;
  v_actor_label text;
begin
  select author_id, title
  into v_post_author, v_post_title
  from public.community_posts
  where id = new.post_id;

  if new.is_anonymous then
    v_actor_id := null;
    v_actor_label := 'Anonymous PESCE Student';
  else
    v_actor_id := new.author_id;
    select coalesce(full_name, 'A PESCE student')
    into v_actor_label
    from public.profiles
    where id = new.author_id;
  end if;

  -- Notify post author (unless replying to own post or blocked)
  if v_post_author is not null
     and v_post_author <> new.author_id
     and not public.is_blocked_between(v_post_author, new.author_id) then
    insert into public.notifications (recipient_id, actor_id, type, title, body, href)
    values (
      v_post_author,
      v_actor_id,
      'post_reply',
      v_actor_label || ' answered your question',
      left(v_post_title, 100),
      '/community/' || new.post_id::text
    );
  end if;

  -- Notify parent comment author if nested reply (and distinct from post author & replier)
  if new.parent_comment_id is not null then
    select author_id into v_parent_author
    from public.community_comments
    where id = new.parent_comment_id;

    if v_parent_author is not null
       and v_parent_author <> new.author_id
       and v_parent_author <> v_post_author
       and not public.is_blocked_between(v_parent_author, new.author_id) then
      insert into public.notifications (recipient_id, actor_id, type, title, body, href)
      values (
        v_parent_author,
        v_actor_id,
        'comment_reply',
        v_actor_label || ' replied to your answer',
        left(new.body, 100),
        '/community/' || new.post_id::text
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_community_comments_notify on public.community_comments;
create trigger trg_community_comments_notify
  after insert on public.community_comments
  for each row execute function public.notify_on_community_comment();
