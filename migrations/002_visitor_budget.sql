alter table model_budget add column if not exists day_started_at timestamptz not null default now();
alter table model_budget add column if not exists day_calls integer not null default 0;

create table if not exists visitor_budget (
  visitor_id text primary key,
  window_started_at timestamptz not null,
  calls integer not null,
  day_started_at timestamptz not null,
  day_calls integer not null
);
