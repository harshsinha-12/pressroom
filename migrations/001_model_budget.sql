create table if not exists model_budget (
  id integer primary key,
  window_started_at timestamptz not null,
  calls integer not null
);

insert into model_budget (id, window_started_at, calls)
values (1, now(), 0)
on conflict (id) do nothing;
