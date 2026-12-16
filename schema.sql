-- Tabellen voor de JDO Lead-opvolger. Uitvoeren in Supabase > SQL Editor.
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (char_length(naam) between 2 and 60),
  telefoon text not null unique,
  interesse text not null default 'Onbekend',
  laatste text,
  status text not null default 'nieuw'
    check (status in ('nieuw','benaderd','interesse','vraag','later','geen','afgemeld','handmatig')),
  batch int not null,
  ai_categorie text,
  historie jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists seclog (
  id bigint generated always as identity primary key,
  soort text not null,
  invoer text,
  at timestamptz not null default now()
);
-- Row Level Security aan en geen policies: niemand kan de tabellen lezen of schrijven
-- met de publieke sleutel. Alleen de server (service role) kan erbij.
alter table leads enable row level security;
alter table seclog enable row level security;
