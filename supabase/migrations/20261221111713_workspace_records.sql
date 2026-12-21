-- BriefReady workspace storage: one row per record, scoped to an owner (server-resolved user id).
create table if not exists public.workspace_records (
  owner_id text not null,
  collection text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, collection, id),
  constraint workspace_records_collection_check check (collection in (
    'projects','tasks','clients','briefs','invoices','emails','messages','followUps',
    'calendarEvents','meetings','documents','ragChunks','automations','activityLog','meta')),
  constraint workspace_records_id_len check (char_length(id) between 1 and 200),
  constraint workspace_records_data_size check (pg_column_size(data) < 500000)
);

create index if not exists workspace_records_owner_collection_idx
  on public.workspace_records (owner_id, collection);

create or replace function public.workspace_records_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists workspace_records_touch on public.workspace_records;
create trigger workspace_records_touch before update on public.workspace_records
  for each row execute function public.workspace_records_touch();

-- Deny-all for browser roles; only the server (service role) may access.
alter table public.workspace_records enable row level security;
revoke all on public.workspace_records from anon, authenticated;
