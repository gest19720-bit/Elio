-- Additive owner-work modules for the Elio rebuild.
-- Existing Elio records are retained. Payroll values are entered manually;
-- this schema does not calculate statutory deductions or move money.

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  invoice_number text not null default ('DRAFT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  customer_name text not null check (char_length(trim(customer_name)) between 1 and 180),
  issue_date date not null default current_date,
  due_date date,
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  line_items jsonb not null default '[]'::jsonb check (jsonb_typeof(line_items) = 'array'),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  status text not null default 'Draft' check (status in ('Draft','Issued','Paid','Void')),
  notes text not null default '',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_amount = subtotal + tax_amount),
  check (due_date is null or due_date >= issue_date),
  unique (business_id, invoice_number)
);

create index if not exists invoices_business_due_idx on public.invoices(business_id, due_date, created_at desc);
alter table public.invoices enable row level security;
drop policy if exists invoices_business_owner on public.invoices;
create policy invoices_business_owner on public.invoices
  for all using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));
grant select, insert, update, delete on public.invoices to authenticated;

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 180),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  time_zone text not null default 'UTC',
  location text not null default '',
  notes text not null default '',
  status text not null default 'Scheduled' check (status in ('Scheduled','Completed','Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index if not exists appointments_business_start_idx on public.appointments(business_id, starts_at);
alter table public.appointments enable row level security;
drop policy if exists appointments_business_owner on public.appointments;
create policy appointments_business_owner on public.appointments
  for all using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));
grant select, insert, update, delete on public.appointments to authenticated;

create table if not exists public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'Draft' check (status in ('Draft','Ready for review','Reviewed','Archived')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period_end >= period_start)
);

create table if not exists public.payroll_items (
  id uuid primary key default gen_random_uuid(),
  payroll_run_id uuid not null references public.payroll_runs(id) on delete cascade,
  worker_name text not null check (char_length(trim(worker_name)) between 1 and 180),
  gross_amount numeric(12,2) not null default 0 check (gross_amount >= 0),
  deductions_amount numeric(12,2) not null default 0 check (deductions_amount >= 0),
  net_amount numeric(12,2) not null default 0 check (net_amount >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payroll_runs_business_period_idx on public.payroll_runs(business_id, period_start desc);
create index if not exists payroll_items_run_idx on public.payroll_items(payroll_run_id, created_at);
alter table public.payroll_runs enable row level security;
alter table public.payroll_items enable row level security;
drop policy if exists payroll_runs_business_owner on public.payroll_runs;
create policy payroll_runs_business_owner on public.payroll_runs
  for all using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));

create or replace function public.is_payroll_run_member(target_payroll_run_id uuid)
returns boolean language sql stable security invoker set search_path = public
as $$
  select exists (
    select 1 from public.payroll_runs r
    where r.id = target_payroll_run_id and public.is_business_member(r.business_id)
  );
$$;

drop policy if exists payroll_items_business_owner on public.payroll_items;
create policy payroll_items_business_owner on public.payroll_items
  for all using (public.is_payroll_run_member(payroll_run_id))
  with check (public.is_payroll_run_member(payroll_run_id));
grant select, insert, update, delete on public.payroll_runs, public.payroll_items to authenticated;
revoke all on function public.is_payroll_run_member(uuid) from public;
grant execute on function public.is_payroll_run_member(uuid) to authenticated;
