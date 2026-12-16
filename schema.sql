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
-- met de publieke sleutel. Alleen de server kan erbij, via beveiligde functies met een geheime code.
alter table leads enable row level security;
alter table seclog enable row level security;

-- Toegang voor de server: beveiligde functies die een geheime code (DB_SECRET) controleren.
-- De code staat in de tabel app_config (key = 'server_secret'); zet die zelf met een insert.
create table if not exists app_config (key text primary key, value text not null);
alter table app_config enable row level security;
revoke all on app_config from anon, authenticated;
-- Functies: api_check, api_leads_list, api_leads_insert, api_lead_get, api_lead_update,
-- api_seclog_insert, api_seclog_list (zie migratie server_api_functions in Supabase).
