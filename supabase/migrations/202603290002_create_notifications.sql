create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('post_like', 'duet_created')),
  post_id uuid references public.posts(id) on delete cascade,
  duet_id uuid references public.duets(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_recipient_created_at
  on public.notifications (recipient_user_id, created_at desc);

create index if not exists idx_notifications_actor_user_id
  on public.notifications (actor_user_id);

alter table public.notifications enable row level security;

drop policy if exists "Users can read own notifications" on public.notifications;
create policy "Users can read own notifications"
on public.notifications
for select
to authenticated
using (auth.uid() = recipient_user_id);

drop policy if exists "Users can insert notifications as themselves" on public.notifications;
create policy "Users can insert notifications as themselves"
on public.notifications
for insert
to authenticated
with check (auth.uid() = actor_user_id);

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
on public.notifications
for update
to authenticated
using (auth.uid() = recipient_user_id)
with check (auth.uid() = recipient_user_id);
