-- Meterline storage schema (Supabase / Postgres).
-- Run in the Supabase SQL editor. The app talks to these tables with the
-- service role key from server routes only. RLS is on with no policies, so
-- the anon key cannot read or write anything.

create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  payload jsonb not null
);

create table if not exists public.leads (
  id bigint generated always as identity primary key,
  report_id text references public.reports(id) on delete set null,
  kind text not null check (kind in ('report', 'alerts')),
  email text not null,
  company text,
  role text,
  spend_band text,
  stack text,
  created_at timestamptz not null default now()
);

create index if not exists leads_report_id_idx on public.leads (report_id);

-- One row per UTC day. `usd` is the reserved + settled LLM spend for that day.
create table if not exists public.llm_spend (
  day text primary key,
  usd numeric not null default 0
);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.llm_spend enable row level security;
