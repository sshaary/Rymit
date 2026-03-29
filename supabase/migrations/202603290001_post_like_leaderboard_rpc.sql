create or replace function public.get_post_like_leaderboard(limit_count integer default 6)
returns table (
  user_id uuid,
  username text,
  score bigint
)
language sql
security definer
set search_path = public
as $$
  select
    p.user_id,
    coalesce(nullif(pr.username, ''), nullif(pr.display_name, ''), left(p.user_id::text, 8)) as username,
    count(pl.post_id)::bigint as score
  from public.posts p
  left join public.post_likes pl on pl.post_id = p.id
  left join public.profiles pr on pr.id = p.user_id
  group by
    p.user_id,
    coalesce(nullif(pr.username, ''), nullif(pr.display_name, ''), left(p.user_id::text, 8))
  order by score desc, max(p.created_at) desc
  limit greatest(limit_count, 0);
$$;

grant execute on function public.get_post_like_leaderboard(integer) to anon, authenticated;
