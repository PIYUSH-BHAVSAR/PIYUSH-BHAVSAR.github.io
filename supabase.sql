-- Run in the Supabase SQL editor after creating your project.
-- This static site's browser uses only the publishable key. RLS controls writes.

create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.portfolio_admins enable row level security;
revoke all on public.portfolio_admins from anon;
grant select on public.portfolio_admins to authenticated;
create policy "Admins can read their own membership"
on public.portfolio_admins for select to authenticated
using (user_id = auth.uid());

create table if not exists public.portfolio_content (
  id integer primary key check (id = 1),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.portfolio_content enable row level security;
grant select on public.portfolio_content to anon, authenticated;
grant update on public.portfolio_content to authenticated;
create policy "Anyone can read the portfolio"
on public.portfolio_content for select to anon, authenticated
using (id = 1);
create policy "Only portfolio admins can update"
on public.portfolio_content for update to authenticated
using (exists (select 1 from public.portfolio_admins where user_id = auth.uid()))
with check (id = 1 and exists (select 1 from public.portfolio_admins where user_id = auth.uid()));

-- The editor starts from content.json until the first publish. This row must exist.
insert into public.portfolio_content (id, content) values (1, '{}'::jsonb)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do update set public = true;

create policy "Anyone can view portfolio media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'portfolio-media');
create policy "Portfolio admins can upload media"
on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-media' and exists (select 1 from public.portfolio_admins where user_id = auth.uid()));

-- After creating your user in Supabase Authentication, replace the UUID below
-- with that user's ID and run this one statement separately:
-- insert into public.portfolio_admins (user_id) values ('YOUR-AUTH-USER-UUID');
