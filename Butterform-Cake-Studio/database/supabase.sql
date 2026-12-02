-- Run once in the SQL Editor of your Supabase project.
create table if not exists public.cake_orders (
  code text primary key, request_id uuid not null unique,
  day date not null, slot text not null check (slot in ('11 am – 1 pm','2 pm – 4 pm','5 pm – 7 pm')),
  name text not null, phone text not null, design jsonb not null,
  price integer not null check (price >= 0),
  status text not null check (status in ('Received','Baking','Ready for pickup','Collected')),
  created timestamptz not null default now(), unique(day,slot)
);
alter table public.cake_orders enable row level security;
revoke all on public.cake_orders from public, anon, authenticated;
grant select, insert, update on public.cake_orders to service_role;

create or replace function public.reserve_cake(p_order jsonb)
returns setof public.cake_orders language plpgsql security invoker set search_path = public as $$
declare saved public.cake_orders%rowtype;
begin
  select * into saved from public.cake_orders where request_id=(p_order->>'request_id')::uuid;
  if found then return next saved; return; end if;
  begin
    insert into public.cake_orders(code,request_id,day,slot,name,phone,design,price,status,created)
    values(p_order->>'code',(p_order->>'request_id')::uuid,(p_order->>'day')::date,p_order->>'slot',
      p_order->>'name',p_order->>'phone',p_order->'design',(p_order->>'price')::int,'Received',now())
    returning * into saved;
  exception when unique_violation then
    select * into saved from public.cake_orders where request_id=(p_order->>'request_id')::uuid;
    if not found then raise; end if;
  end;
  return next saved;
end; $$;
revoke all on function public.reserve_cake(jsonb) from public, anon, authenticated;
grant execute on function public.reserve_cake(jsonb) to service_role;
