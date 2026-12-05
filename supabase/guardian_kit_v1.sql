-- 🛡 Guardian Kit v1.1 — Marble Art CRM own database (givcxgzhfoetujhrjgvc) · 05/12/2026 · paste once in Supabase → SQL Editor → Run. Safe to run twice.
create table if not exists public.guard_blocks (ip text primary key, until timestamptz not null, reason text, hits int default 0, created_at timestamptz default now(), unblocked_at timestamptz);
create table if not exists public.guard_devices (id bigserial primary key, app text not null default '', email text not null, fp text not null, country text, ua text, last_ip text, first_at timestamptz default now(), last_at timestamptz default now(), unique (app, email, fp));
create table if not exists public.guard_counts (day date not null, tbl text not null, n bigint not null, primary key (day, tbl));
-- only if the app has NO security log of its own:
create table if not exists public.guard_events (id bigserial primary key, at timestamptz default now(), app text default '', kind text not null, path text, ip text, country text, ua text, detail text);
create index if not exists guard_events_at on public.guard_events (at desc);
create index if not exists guard_events_ip on public.guard_events (ip, kind, at desc);
-- only if the app has no app_health table:
create table if not exists public.app_health (key text primary key, ok boolean, error text, checked_at timestamptz, last_ok_at timestamptz);
alter table public.guard_blocks enable row level security;
alter table public.guard_devices enable row level security;
alter table public.guard_counts enable row level security;
alter table public.guard_events enable row level security;
alter table public.app_health enable row level security;
create or replace function public.guard_table_counts(schemas text[] default array['public'])
returns table(tbl text, n bigint) language plpgsql security definer set search_path = public as $$
declare r record; c bigint;
begin
  for r in select table_schema s, table_name t from information_schema.tables
           where table_schema = any(schemas) and table_type = 'BASE TABLE' and table_name not like '%backup%' and table_name not like 'guard\_%'
  loop
    execute format('select count(*) from %I.%I', r.s, r.t) into c;
    tbl := r.s || '.' || r.t; n := c; return next;
  end loop;
end $$;
revoke all on function public.guard_table_counts(text[]) from public, anon, authenticated;
grant execute on function public.guard_table_counts(text[]) to service_role;
