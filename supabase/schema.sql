-- Schema already applied to Supabase (Supabase project wsb-task-planner, migration wsb_task_report_init). Kept here for reference.
create table public.wsb_developers (
  id bigint generated always as identity primary key,
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.wsb_task_reports (
  id bigint generated always as identity primary key,
  developer_name text not null,
  report_date date not null,
  status text not null check (status in ('Office','Work From Home','Visit','Late Office','Half Day','Leave')),
  tasks text, reason text,
  late_work boolean not null default false,
  late_work_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (developer_name, report_date)
);
alter table public.wsb_developers enable row level security;
alter table public.wsb_task_reports enable row level security;
create policy "wsb dev read" on public.wsb_developers for select to anon, authenticated using (true);
create policy "wsb dev insert" on public.wsb_developers for insert to anon, authenticated with check (true);
create policy "wsb dev update" on public.wsb_developers for update to anon, authenticated using (true) with check (true);
create policy "wsb rep read" on public.wsb_task_reports for select to anon, authenticated using (true);
create policy "wsb rep insert" on public.wsb_task_reports for insert to anon, authenticated with check (true);
create policy "wsb rep update" on public.wsb_task_reports for update to anon, authenticated using (true) with check (true);
create policy "wsb rep delete" on public.wsb_task_reports for delete to anon, authenticated using (true);
insert into public.wsb_developers (name) values ('Mushfiq'), ('Redwan'), ('Heemal'), ('Delwar');
