-- DigiCraftora booking system: schema, constraints, RLS, atomic functions.
-- Run once in the Supabase SQL editor (or `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- settings
create table if not exists public.booking_settings (
  id int primary key default 1 check (id = 1),
  timezone text not null default 'Asia/Kolkata',
  slot_minutes int not null default 30 check (slot_minutes between 15 and 240),
  buffer_minutes int not null default 0 check (buffer_minutes between 0 and 120),
  min_notice_hours int not null default 12 check (min_notice_hours between 0 and 720),
  max_advance_days int not null default 60 check (max_advance_days between 1 and 365),
  updated_at timestamptz not null default now()
);
-- PLACEHOLDER defaults: real business hours were not provided. Edit in the admin dashboard.
insert into public.booking_settings (id) values (1) on conflict do nothing;

-- weekday: 0 = Sunday ... 6 = Saturday (local business calendar)
create table if not exists public.business_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  is_open boolean not null default false,
  opening_time time not null default '10:00',
  closing_time time not null default '18:00',
  check (closing_time > opening_time)
);
insert into public.business_hours (weekday, is_open) values
  (0, false), (1, true), (2, true), (3, true), (4, true), (5, true), (6, true)
on conflict do nothing;

create table if not exists public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);
create index if not exists blocked_slots_range_idx on public.blocked_slots (start_at, end_at);

-- ------------------------------------------------------------- admin users
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  customer_email text not null check (char_length(customer_email) <= 254),
  customer_phone text not null check (char_length(customer_phone) between 7 and 20),
  service text not null check (service in (
    'web_design','ecommerce','salon_booking','logo_design',
    'digital_marketing','seo','domain_hosting','other')),
  appointment_date date not null,          -- local business date
  start_time time not null,                -- local business time
  end_time time not null,
  start_at timestamptz not null,           -- same instant in UTC
  end_at timestamptz not null,
  timezone text not null,
  meeting_method text not null check (meeting_method in ('whatsapp','phone','google_meet')),
  project_description text check (char_length(project_description) <= 1000),
  status text not null default 'pending' check (status in (
    'pending','approved','rejected','cancelled','reschedule_requested','completed')),
  change_request text check (change_request in ('cancel','reschedule')),
  change_request_note text check (char_length(change_request_note) <= 500),
  requested_start_at timestamptz,          -- customer's preferred new time (not reserved)
  secure_management_token_hash text not null,
  token_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  -- Time range used by the exclusion constraint below.
  during tstzrange generated always as (tstzrange(start_at, end_at, '[)')) stored,
  -- OCCUPIED RULE: pending, approved and reschedule_requested bookings hold their slot.
  -- rejected, cancelled and completed bookings release it.
  constraint appointments_no_overlap exclude using gist (during with &&)
    where (status in ('pending','approved','reschedule_requested'))
);
create index if not exists appointments_date_idx on public.appointments (appointment_date);
create index if not exists appointments_status_idx on public.appointments (status);
create index if not exists appointments_email_idx on public.appointments (lower(customer_email));

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists appointments_touch on public.appointments;
create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();

-- Audit / reschedule history. Never store customer PII here.
create table if not exists public.appointment_events (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  actor text not null,                     -- 'customer' | 'system' | 'admin:<uuid>'
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists appointment_events_appt_idx on public.appointment_events (appointment_id);

-- --------------------------------------------------------------------- RLS
alter table public.booking_settings enable row level security;
alter table public.business_hours enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.admin_users enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_events enable row level security;

-- No policies for anon: everything is denied by default. Public traffic goes through
-- server API routes that use the service-role key (which bypasses RLS).
revoke all on public.booking_settings, public.business_hours, public.blocked_slots,
  public.admin_users, public.appointments, public.appointment_events from anon, authenticated;

-- A signed-in user may only see whether THEY are an admin.
grant select on public.admin_users to authenticated;
drop policy if exists admin_users_self on public.admin_users;
create policy admin_users_self on public.admin_users
  for select to authenticated using (user_id = auth.uid());

-- ------------------------------------------------------- atomic functions
-- Concurrency: the exclusion constraint is the arbiter. If two transactions insert
-- overlapping rows, one fails with exclusion_violation and returns slot_taken.
create or replace function public.create_booking(
  p_reference text, p_name text, p_email text, p_phone text, p_service text,
  p_method text, p_description text, p_date date, p_start_time time, p_end_time time,
  p_start_at timestamptz, p_end_at timestamptz, p_timezone text,
  p_token_hash text, p_token_expires timestamptz
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if exists (select 1 from blocked_slots b
             where tstzrange(b.start_at, b.end_at, '[)') && tstzrange(p_start_at, p_end_at, '[)')) then
    return jsonb_build_object('ok', false, 'error', 'slot_unavailable');
  end if;

  insert into appointments (booking_reference, customer_name, customer_email, customer_phone,
    service, meeting_method, project_description, appointment_date, start_time, end_time,
    start_at, end_at, timezone, secure_management_token_hash, token_expires_at)
  values (p_reference, p_name, p_email, p_phone, p_service, p_method, p_description,
    p_date, p_start_time, p_end_time, p_start_at, p_end_at, p_timezone, p_token_hash, p_token_expires)
  returning id into v_id;

  insert into appointment_events (appointment_id, actor, action) values (v_id, 'customer', 'created');
  return jsonb_build_object('ok', true, 'id', v_id, 'reference', p_reference);
exception
  when exclusion_violation then
    return jsonb_build_object('ok', false, 'error', 'slot_taken');
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'reference_conflict');
end $$;

create or replace function public.reschedule_appointment(
  p_id uuid, p_date date, p_start_time time, p_end_time time,
  p_start_at timestamptz, p_end_at timestamptz, p_actor text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_old record;
begin
  select * into v_old from appointments where id = p_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if v_old.status not in ('pending','approved','reschedule_requested') then
    return jsonb_build_object('ok', false, 'error', 'invalid_status');
  end if;
  if exists (select 1 from blocked_slots b
             where tstzrange(b.start_at, b.end_at, '[)') && tstzrange(p_start_at, p_end_at, '[)')) then
    return jsonb_build_object('ok', false, 'error', 'slot_unavailable');
  end if;

  update appointments set appointment_date = p_date, start_time = p_start_time,
    end_time = p_end_time, start_at = p_start_at, end_at = p_end_at,
    status = 'approved', change_request = null, change_request_note = null,
    requested_start_at = null
  where id = p_id;

  insert into appointment_events (appointment_id, actor, action, details)
  values (p_id, p_actor, 'rescheduled',
    jsonb_build_object('from', v_old.start_at, 'to', p_start_at));
  return jsonb_build_object('ok', true);
exception
  when exclusion_violation then
    return jsonb_build_object('ok', false, 'error', 'slot_taken');
end $$;

-- Only the server (service role) may call these.
revoke execute on function public.create_booking(text,text,text,text,text,text,text,date,time,time,timestamptz,timestamptz,text,text,timestamptz) from public, anon, authenticated;
revoke execute on function public.reschedule_appointment(uuid,date,time,time,timestamptz,timestamptz,text) from public, anon, authenticated;
grant execute on function public.create_booking(text,text,text,text,text,text,text,date,time,time,timestamptz,timestamptz,text,text,timestamptz) to service_role;
grant execute on function public.reschedule_appointment(uuid,date,time,time,timestamptz,timestamptz,text) to service_role;
