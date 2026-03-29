-- Ensure like rows are cleaned up automatically when parent post/duet is deleted.
do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attnum = any(c.conkey)
    where c.contype = 'f'
      and n.nspname = 'public'
      and t.relname = 'post_likes'
      and a.attname = 'post_id'
  loop
    execute format('alter table public.post_likes drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.post_likes
  add constraint post_likes_post_id_fkey
  foreign key (post_id)
  references public.posts(id)
  on delete cascade;

do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attnum = any(c.conkey)
    where c.contype = 'f'
      and n.nspname = 'public'
      and t.relname = 'duet_likes'
      and a.attname = 'duet_id'
  loop
    execute format('alter table public.duet_likes drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.duet_likes
  add constraint duet_likes_duet_id_fkey
  foreign key (duet_id)
  references public.duets(id)
  on delete cascade;
