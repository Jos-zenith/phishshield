create table if not exists institution_api_keys (
  id uuid primary key default gen_random_uuid(),
  institution_name text not null,
  api_key text unique not null default encode(gen_random_bytes(32), 'hex'),
  tier text check (tier in ('basic', 'premium')) default 'basic',
  rate_limit_per_min int default 100,
  is_active boolean default true,
  created_at timestamptz default now(),
  last_used_at timestamptz
);

create table if not exists cyber_credit_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  phone_hash text unique,
  score int not null check (score between 300 and 850),
  rating text,
  accuracy_rate numeric,
  simulations_completed int,
  scans_completed int,
  threats_reported int,
  share_with_institutions boolean default false,
  computed_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists institution_query_log (
  id uuid primary key default gen_random_uuid(),
  api_key_id uuid references institution_api_keys(id),
  queried_phone_hash text,
  result_returned text,
  queried_at timestamptz default now()
);

create index if not exists idx_cyber_credit_scores_phone_hash on cyber_credit_scores(phone_hash);
create index if not exists idx_institution_query_log_api_key_id_queried_at on institution_query_log(api_key_id, queried_at);

alter table institution_api_keys enable row level security;
alter table cyber_credit_scores enable row level security;
alter table institution_query_log enable row level security;

drop policy if exists "Allow institution key service access" on institution_api_keys;
drop policy if exists "Allow cyber credit service access" on cyber_credit_scores;
drop policy if exists "Allow institution audit service access" on institution_query_log;

create policy "Allow institution key service access"
  on institution_api_keys
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Allow cyber credit service access"
  on cyber_credit_scores
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Allow institution audit service access"
  on institution_query_log
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
