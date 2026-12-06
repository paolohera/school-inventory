-- School Inventory Management System: schema, roles, RLS, audit log

-- ───────── Tables ─────────
create table public.departments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  code        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  full_name     text not null default '',
  role          text not null default 'staff' check (role in ('admin', 'staff')),
  department_id uuid references public.departments(id) on delete set null,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.equipment (
  id            uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  asset_no      text,
  name          text not null,
  description   text,
  serial_no     text,
  quantity      integer not null default 1 check (quantity >= 0),
  unit          text not null default 'PC',
  category      text,
  building      text,
  room          text,
  date_acquired date,
  status        text not null default 'serviceable'
                check (status in ('serviceable','for_repair','for_calibration','condemned','partial','instructional','display')),
  remarks       text,
  archived      boolean not null default false,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index equipment_department_idx on public.equipment (department_id);
create index equipment_archived_idx on public.equipment (archived);

create table public.activity_log (
  id             bigint generated always as identity primary key,
  equipment_id   uuid,
  equipment_name text,
  department_id  uuid,
  user_id        uuid references public.profiles(id) on delete set null,
  user_name      text,
  action         text not null,
  details        jsonb,
  created_at     timestamptz not null default now()
);
create index activity_log_dept_idx on public.activity_log (department_id, created_at desc);

-- ───────── Helper functions ─────────
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and active)
$$;

create function public.my_department() returns uuid
language sql stable security definer set search_path = '' as $$
  select department_id from public.profiles where id = auth.uid() and active
$$;

-- ───────── Triggers ─────────
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger equipment_touch before update on public.equipment
  for each row execute function public.touch_updated_at();

create function public.log_equipment_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uname text := (select full_name from public.profiles where id = auth.uid());
begin
  if tg_op = 'INSERT' then
    insert into public.activity_log (equipment_id, equipment_name, department_id, user_id, user_name, action, details)
    values (new.id, new.name, new.department_id, auth.uid(), uname, 'created',
            jsonb_build_object('quantity', new.quantity, 'status', new.status));
  elsif tg_op = 'UPDATE' then
    insert into public.activity_log (equipment_id, equipment_name, department_id, user_id, user_name, action, details)
    values (new.id, new.name, new.department_id, auth.uid(), uname,
            case when old.archived <> new.archived then (case when new.archived then 'archived' else 'restored' end) else 'updated' end,
            jsonb_build_object('from', jsonb_build_object('quantity', old.quantity, 'status', old.status),
                               'to',   jsonb_build_object('quantity', new.quantity, 'status', new.status)));
  else
    insert into public.activity_log (equipment_id, equipment_name, department_id, user_id, user_name, action)
    values (old.id, old.name, old.department_id, auth.uid(), uname, 'deleted');
  end if;
  return null;
end $$;
create trigger equipment_log after insert or update or delete on public.equipment
  for each row execute function public.log_equipment_change();

-- ───────── API privileges ─────────
-- Explicit grants so this works even when "Grant API access to new tables
-- automatically" is OFF in the Supabase project. RLS below still restricts rows.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.departments, public.profiles, public.equipment to authenticated;
grant select on public.activity_log to authenticated;
grant all on public.departments, public.profiles, public.equipment, public.activity_log to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on function public.is_admin(), public.my_department() to authenticated;

-- ───────── Row Level Security ─────────
alter table public.departments  enable row level security;
alter table public.profiles     enable row level security;
alter table public.equipment    enable row level security;
alter table public.activity_log enable row level security;

-- departments: everyone signed in can read; only admins change
create policy "departments read"  on public.departments for select to authenticated using (true);
create policy "departments admin" on public.departments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- profiles: read your own (admins read all); only admins change
create policy "profiles read"  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles admin" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- equipment: admins see everything, staff only their own department
create policy "equipment read" on public.equipment for select to authenticated
  using (public.is_admin() or department_id = public.my_department());
create policy "equipment insert" on public.equipment for insert to authenticated
  with check (public.is_admin() or department_id = public.my_department());
create policy "equipment update" on public.equipment for update to authenticated
  using (public.is_admin() or department_id = public.my_department())
  with check (public.is_admin() or department_id = public.my_department());
create policy "equipment delete" on public.equipment for delete to authenticated
  using (public.is_admin());

-- activity log: read-only, scoped the same way (rows are written by the trigger)
create policy "activity read" on public.activity_log for select to authenticated
  using (public.is_admin() or department_id = public.my_department());

-- ───────── Starting data: the three departments ─────────
insert into public.departments (name, code, description) values
  ('Aircraft Laboratory', 'AIRCRAFT', 'Airframe & Powerplant laboratory'),
  ('Clinic',              'CLINIC',   'Nurse clinic'),
  ('Computer Laboratory', 'COMPLAB',  'Computer laboratory');
