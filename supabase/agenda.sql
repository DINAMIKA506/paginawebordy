-- Agenda personal de Ordy: documentos privados por cuenta.
-- Aditivo: no modifica ninguna tabla existente. Ejecutar una sola vez.

create table if not exists public.ordy_agenda_docs (
  user_id uuid not null references public.ordy_profiles(id) on delete cascade,
  collection text not null check (collection in ('clients','ev','pay','months','inbox','stk','meta','weeks','goals','archivos')),
  doc_id text not null check (doc_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, doc_id)
);

create or replace function public.ordy_agenda_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.ordy_agenda_touch() from public, anon, authenticated;

drop trigger if exists ordy_agenda_touch on public.ordy_agenda_docs;
create trigger ordy_agenda_touch before update on public.ordy_agenda_docs
for each row execute function public.ordy_agenda_touch();

alter table public.ordy_agenda_docs enable row level security;
revoke all on table public.ordy_agenda_docs from anon, authenticated;

comment on table public.ordy_agenda_docs is 'Contenido privado de la agenda personal de cada cuenta Ordy.';
