-- PipelinePro — PostgreSQL schema (production mode)
-- Works on free tiers: Neon, Supabase, or any PostgreSQL 14+.
-- Run:  psql "$DATABASE_URL" -f db/schema.sql && psql "$DATABASE_URL" -f db/seed.sql

create extension if not exists pgcrypto;

create type deal_stage as enum ('Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost');
create type contact_status as enum ('Customer', 'Prospect', 'Partner');
create type task_priority as enum ('High', 'Medium', 'Low');

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'Sales Rep',
  created_at timestamptz not null default now()
);

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text,
  created_at timestamptz not null default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  name text not null,
  role text,
  email text,
  phone text,
  city text,
  status contact_status not null default 'Prospect',
  last_touch_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists contact_notes (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists deals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  owner_id uuid references users(id) on delete set null,
  title text not null,
  value_usd integer not null check (value_usd >= 0),
  stage deal_stage not null default 'Lead',
  probability smallint not null default 25 check (probability between 0 and 100),
  expected_close date,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists deals_stage_idx on deals(stage);
create index if not exists deals_close_idx on deals(expected_close);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references deals(id) on delete cascade,
  owner_id uuid references users(id) on delete set null,
  title text not null,
  related text,
  due_date date not null,
  priority task_priority not null default 'Medium',
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references users(id) on delete set null,
  kind text not null check (kind in ('deal', 'contact', 'task', 'note')),
  body text not null,
  created_at timestamptz not null default now()
);
