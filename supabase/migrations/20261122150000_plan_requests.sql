-- A user's request to be manually switched to Pro/Business (no payment
-- provider yet — see CLAUDE.md "На первом этапе оплату не подключаем").
-- Visible and actionable only from the admin panel, via the service-role
-- client, so there is no update/delete policy for authenticated here.
create table public.plan_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete set null,
  name text not null,
  contact text not null,
  requested_plan text not null check (requested_plan in ('pro', 'business')),
  status text not null default 'new' check (status in ('new', 'contacted', 'done', 'dismissed')),
  created_at timestamptz not null default now()
);

create index plan_requests_user_id_idx on public.plan_requests (user_id);

alter table public.plan_requests enable row level security;

create policy "plan_requests_insert_own"
  on public.plan_requests for insert
  with check (user_id = auth.uid());

create policy "plan_requests_select_own"
  on public.plan_requests for select
  using (user_id = auth.uid());
