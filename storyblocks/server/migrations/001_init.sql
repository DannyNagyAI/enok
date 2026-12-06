-- Storyblocks – initial schema.
-- Data minimisation: students have a nickname + avatar only (no email, no full name, no birth date).
create extension if not exists pgcrypto;
create extension if not exists citext;

create table teachers (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  password_hash text not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references teachers(id) on delete cascade,
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);
create index classes_teacher_idx on classes(teacher_id);

create table students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  nickname text not null,
  avatar text not null,
  pin_hash text not null,
  created_at timestamptz not null default now(),
  unique (class_id, avatar)
);
create index students_class_idx on students(class_id);

-- Only a SHA-256 of the session token is stored, so a database leak can't be replayed.
create table sessions (
  token_hash text primary key,
  teacher_id uuid references teachers(id) on delete cascade,
  student_id uuid references students(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check ((teacher_id is null) <> (student_id is null))
);
create index sessions_expires_idx on sessions(expires_at);

create table books (
  student_id uuid not null references students(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (student_id, id)
);

create table progress (
  id bigserial primary key,
  student_id uuid not null references students(id) on delete cascade,
  kind text not null check (kind in ('sentences', 'words')),
  exercise_id text not null,
  created_at timestamptz not null default now()
);
create index progress_student_idx on progress(student_id);

-- Who did what – never the content itself.
create table audit_log (
  id bigserial primary key,
  actor text not null,
  action text not null,
  target text,
  at timestamptz not null default now()
);
