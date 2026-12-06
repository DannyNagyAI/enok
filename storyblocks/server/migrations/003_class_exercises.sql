-- Teacher-made sentence exercises, shared with everyone in one class.
create table class_exercises (
  class_id uuid not null references classes(id) on delete cascade,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (class_id, id)
);
