-- Performance indexes for feed and interaction lookups.
create index if not exists idx_posts_created_at on public.posts (created_at desc);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'duets' and column_name = 'parent_post_id'
  ) then
    create index if not exists idx_duets_parent_post_id on public.duets (parent_post_id);
  elsif exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'duets' and column_name = 'parent_id'
  ) then
    create index if not exists idx_duets_parent_id on public.duets (parent_id);
  end if;
end $$;

create index if not exists idx_post_likes_user_id on public.post_likes (user_id);
create index if not exists idx_post_likes_post_id on public.post_likes (post_id);
create index if not exists idx_post_likes_post_user on public.post_likes (post_id, user_id);

create index if not exists idx_duet_likes_user_id on public.duet_likes (user_id);
create index if not exists idx_duet_likes_duet_id on public.duet_likes (duet_id);
create index if not exists idx_duet_likes_duet_user on public.duet_likes (duet_id, user_id);
