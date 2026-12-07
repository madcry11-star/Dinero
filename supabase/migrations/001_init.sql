-- Mi Dinero Claro · esquema inicial
-- Pégalo completo en Supabase → SQL Editor → Run.

create extension if not exists "pgcrypto";

-- Perfil y configuración -------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  monthly_income numeric(10,2) not null default 995,
  payday_1 int not null default 1  check (payday_1 between 1 and 28),
  payday_2 int not null default 15 check (payday_2 between 2 and 28),
  emergency_goal numeric(10,2) not null default 1000,
  created_at timestamptz not null default now()
);

-- Plan por quincena: ahorro, súper y salidas con la hija
create table public.plans (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  quincena smallint not null check (quincena in (1,2)),
  savings numeric(10,2) not null default 50,
  groceries numeric(10,2) not null default 100,
  daughter numeric(10,2) not null default 40,
  primary key (user_id, quincena)
);

-- Facturas fijas. due_day = 0 significa "último día del mes"
create table public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  amount numeric(10,2) not null check (amount >= 0),
  due_day int not null check (due_day between 0 and 31),
  quincena smallint not null check (quincena in (1,2)),
  is_variable boolean not null default false,
  sort int not null default 0
);

-- Quincenas recibidas. period_key = 'YYYY-MM-q1' | 'YYYY-MM-q2'
create table public.paychecks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period_key text not null,
  quincena smallint not null check (quincena in (1,2)),
  amount numeric(10,2) not null check (amount > 0),
  received_on date not null default current_date,
  unique (user_id, period_key)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  category text not null check (category in ('comida','tienda','transporte','super','hija','emergencia','otros')),
  note text,
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index expenses_user_date on public.expenses (user_id, spent_on desc);

create table public.bill_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bill_id uuid not null references public.bills(id) on delete cascade,
  period_key text not null,
  amount numeric(10,2) not null,
  paid_on date not null default current_date,
  unique (bill_id, period_key)
);

create table public.savings_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  made_on date not null default current_date,
  period_key text
);

create table public.user_badges (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);

-- Seguridad: cada persona solo ve y modifica lo suyo -----------------------
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['plans','bills','paychecks','expenses','bill_payments','savings_deposits','user_badges']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Crea (si faltan) perfil, plan y facturas. Es seguro llamarla varias veces ----
create or replace function public.seed_user(uid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (uid) on conflict do nothing;
  insert into public.plans (user_id, quincena) values (uid, 1), (uid, 2) on conflict do nothing;
  if not exists (select 1 from public.bills where user_id = uid) then
    insert into public.bills (user_id, name, amount, due_day, quincena, is_variable, sort) values
      (uid, 'Gimnasio', 35, 5, 1, false, 1),
      (uid, 'Luz', 75, 14, 1, false, 2),
      (uid, 'Agua', 35, 24, 2, false, 3),
      (uid, 'Internet', 40, 0, 2, false, 4),
      (uid, 'Celular', 20, 0, 2, false, 5),
      (uid, 'Colegio', 25, 0, 2, false, 6),
      (uid, 'Gasto fijo extra', 35, 0, 2, true, 7);
  end if;
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.seed_user(new.id);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- La app la llama si por alguna razón tu cuenta no tiene datos iniciales
create or replace function public.ensure_setup()
returns void language sql security definer set search_path = public as $$
  select public.seed_user(auth.uid());
$$;
revoke all on function public.seed_user(uuid) from public, anon, authenticated;
grant execute on function public.ensure_setup() to authenticated;
