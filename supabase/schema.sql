-- Movement Register schema (already applied to Supabase project Movement-book-Online, migration movement_register_init)

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text, designation text,
  role text not null default 'staff' check (role in ('admin','auditor','staff')),
  active boolean not null default false,
  setup_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.movement_types (
  id bigint generated always as identity primary key,
  name text not null unique, active boolean not null default true, sort int not null default 0
);
create table public.movements (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  movement_date date not null, movement_type text not null,
  place text, purpose text not null,
  out_time time, return_time time, remarks text,  -- not used by the app any more
  full_name text, designation text,            -- snapshot from profile (trigger)
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index movements_date_idx on public.movements (movement_date);
create index movements_user_date_idx on public.movements (user_id, movement_date);

insert into public.movement_types (name, sort) values
  ('Work From Home',1),('Site / Project Visit',2),('Meeting Visit',3),('Holiday Work',4),
  ('Half Day',5),('Night Duty / Extra Hours',5),('Late Arrival (Official)',6),('Official Tour',7),('Other',99);

create or replace function public.my_role() returns text language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() and active $$;

-- auth user -> profile; only admin-created accounts (app_metadata.role) are active
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  insert into public.profiles (id, email, role, active)
  values (new.id, new.email, coalesce(nullif(new.raw_app_meta_data->>'role',''),'staff'), (new.raw_app_meta_data ? 'role'));
  return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- non-admins cannot change role / active / email
create or replace function public.protect_profile() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  if auth.uid() is not null and coalesce(public.my_role(),'') <> 'admin' then
    new.role := old.role; new.active := old.active; new.email := old.email;
  end if;
  new.updated_at := now(); return new; end $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile();

create or replace function public.movement_fill() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  select p.full_name, p.designation into new.full_name, new.designation from public.profiles p where p.id = new.user_id;
  new.updated_at := now(); return new; end $$;
create trigger movements_fill before insert or update on public.movements for each row execute function public.movement_fill();

alter table public.profiles enable row level security;
alter table public.movement_types enable row level security;
alter table public.movements enable row level security;

create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.my_role() in ('admin','auditor'));
create policy "profiles update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.my_role() = 'admin') with check (id = auth.uid() or public.my_role() = 'admin');
create policy "types read" on public.movement_types for select to authenticated using (true);
create policy "types admin insert" on public.movement_types for insert to authenticated with check (public.my_role() = 'admin');
create policy "types admin update" on public.movement_types for update to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
create policy "movements read" on public.movements for select to authenticated
  using (user_id = auth.uid() or public.my_role() in ('admin','auditor'));
create policy "movements insert own" on public.movements for insert to authenticated
  with check (user_id = auth.uid() and public.my_role() is not null);
create policy "movements update" on public.movements for update to authenticated
  using ((user_id = auth.uid() and public.my_role() is not null) or public.my_role() = 'admin')
  with check ((user_id = auth.uid() and public.my_role() is not null) or public.my_role() = 'admin');
create policy "movements delete" on public.movements for delete to authenticated
  using ((user_id = auth.uid() and public.my_role() is not null) or public.my_role() = 'admin');

revoke all on public.profiles, public.movement_types, public.movements from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.movement_types to authenticated;
grant select, insert, update, delete on public.movements to authenticated;

-- ===== Migration owner_privacy (applied) =====
-- The owner account (Mushfiq): other admins/auditors only see its name and designation, and cannot change it.
alter table public.profiles add column is_owner boolean not null default false;
revoke select, update on public.profiles from authenticated;
grant select (id, full_name, designation, active, setup_done, created_at, is_owner) on public.profiles to authenticated;
grant update (full_name, designation, setup_done) on public.profiles to authenticated;
-- my_profile(): own full row. directory(): people list for admin/auditor with the owner's email and role hidden.
-- protect_profile trigger: only the owner can change the owner's row; is_owner cannot be changed through the API.
