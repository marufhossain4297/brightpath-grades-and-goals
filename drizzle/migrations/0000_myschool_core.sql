
create table public.settings (
  user_id uuid primary key,
  school text not null default 'Istituto Italo Calvino',
  location text not null default 'Via Borzoli, Genova',
  class_name text not null default '1GII',
  school_year text not null default '2026/2027',
  grade_year text not null default 'Prima superiore',
  website text not null default 'https://calvino.edu.it/',
  timetable_url text not null default 'https://calvino.edu.it/orario/',
  annual_hours numeric,
  lessons_done_hours numeric,
  absence_limit_pct numeric not null default 25 check (absence_limit_pct > 0 and absence_limit_pct <= 100),
  q1_end date not null default '2027-01-31',
  updated_at timestamptz not null default now()
);
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  weekly_hours numeric not null default 0 check (weekly_hours >= 0),
  target numeric not null default 6 check (target between 1 and 10),
  created_at timestamptz not null default now()
);
create index on public.subjects(user_id);
create table public.grades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  value numeric(4,2) not null check (value >= 1 and value <= 10),
  date date not null default current_date,
  kind text not null default 'scritto' check (kind in ('scritto','orale','pratico')),
  weight numeric not null default 1 check (weight > 0 and weight <= 10),
  notes text,
  created_at timestamptz not null default now()
);
create index on public.grades(user_id, date);
create index on public.grades(subject_id);
create table public.absences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  date date not null default current_date,
  kind text not null default 'assenza' check (kind in ('assenza','parziale','ritardo','uscita')),
  hours numeric not null check (hours > 0 and hours <= 12),
  derogation boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);
create index on public.absences(user_id, date);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  kind text not null default 'verifica' check (kind in ('verifica','interrogazione','compito','progetto','scadenza')),
  date date not null,
  notes text,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.events(user_id, date);
create index on public.events(subject_id);

do $$ declare t text; begin
  foreach t in array array['settings','subjects','grades','absences','events'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
