-- Pilot interest from the landing page. Only what we need to get in touch.
create table pilot_signups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email citext not null,
  school text not null,
  municipality text not null,
  role text not null,
  grade text not null,
  message text not null default '',
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index pilot_signups_created_idx on pilot_signups(created_at);
