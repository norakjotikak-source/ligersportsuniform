-- Run this in Supabase SQL Editor to create the order table.
-- The products table is expected to already exist.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_full_name text not null,
  email text not null,
  phone text not null,
  items jsonb not null,
  total numeric(10,2) not null,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

-- Basic prototype policy: allows anonymous customers to submit pending orders.
-- Do not grant public SELECT/UPDATE/DELETE. For production, move order creation
-- into a Supabase Edge Function that validates product prices and stock server-side.
drop policy if exists "Allow public pending order inserts" on public.orders;
create policy "Allow public pending order inserts"
on public.orders
for insert
to anon
with check (payment_status = 'pending');

grant insert on public.orders to anon;
revoke select, update, delete on public.orders from anon, authenticated;
