create extension if not exists pgcrypto;

create table if not exists public.clients (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  instagram text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.works (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text references public.clients(id) on delete set null,
  title text not null,
  service text not null,
  date date not null,
  start_time time,
  end_time time,
  location text,
  total_value numeric(12,2) not null default 0,
  amount_received numeric(12,2) not null default 0,
  due_date date,
  status text not null default 'confirmado'
    check (status in ('orcamento','confirmado','realizado','entregue','cancelado')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  description text not null,
  value numeric(12,2) not null default 0,
  category text not null,
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;
alter table public.works enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "clients_own_rows" on public.clients;
drop policy if exists "works_own_rows" on public.works;
drop policy if exists "expenses_own_rows" on public.expenses;

create policy "clients_own_rows" on public.clients
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "works_own_rows" on public.works
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "expenses_own_rows" on public.expenses
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create index if not exists clients_user_id_idx on public.clients(user_id);
create index if not exists works_user_date_idx on public.works(user_id, date);
create index if not exists expenses_user_date_idx on public.expenses(user_id, date);
