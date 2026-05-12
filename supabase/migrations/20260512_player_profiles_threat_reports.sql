create table if not exists player_profiles (
  id uuid primary key default gen_random_uuid(),
  name text,
  points int not null default 0,
  level int not null default 1,
  streak int not null default 0,
  scans_completed int not null default 0,
  simulations_completed int not null default 0,
  correct_answers int not null default 0,
  badges jsonb not null default '[]'::jsonb,
  cyber_credit_score int not null default 500,
  threats_reported int not null default 0,
  accuracy_rate numeric not null default 0,
  completed_simulations jsonb not null default '[]'::jsonb,
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

create table if not exists threat_reports (
  id uuid primary key default gen_random_uuid(),
  user_phone text,
  message_content text not null,
  risk_level text not null check (risk_level in ('safe', 'suspicious', 'dangerous')),
  risk_score int not null check (risk_score between 0 and 100),
  channel text not null,
  district text,
  state text,
  campaign text,
  full_result jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_player_profiles_points on player_profiles(points desc);
create index if not exists idx_player_profiles_level on player_profiles(level desc);
create index if not exists idx_threat_reports_created_at on threat_reports(created_at desc);
create index if not exists idx_threat_reports_risk_score on threat_reports(risk_score desc);

alter table player_profiles enable row level security;
alter table threat_reports enable row level security;

drop policy if exists "Allow public read player profiles" on player_profiles;
drop policy if exists "Allow public write player profiles" on player_profiles;
drop policy if exists "Allow public read threat reports" on threat_reports;
drop policy if exists "Allow service insert threat reports" on threat_reports;

create policy "Allow public read player profiles"
  on player_profiles
  for select
  using (true);

create policy "Allow public write player profiles"
  on player_profiles
  for insert
  with check (true);

create policy "Allow public update player profiles"
  on player_profiles
  for update
  using (true)
  with check (true);

create policy "Allow public read threat reports"
  on threat_reports
  for select
  using (true);

create policy "Allow service insert threat reports"
  on threat_reports
  for insert
  with check (auth.role() = 'service_role');