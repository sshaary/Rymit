-- Allow public read access for profile fields used in feed rendering.
alter table public.profiles enable row level security;

grant select on table public.profiles to anon, authenticated;

drop policy if exists "Public read profiles" on public.profiles;
create policy "Public read profiles"
on public.profiles
for select
to public
using (true);
