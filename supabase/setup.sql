-- ESS Planner · Configuración del servidor (Supabase)
-- Cómo usarlo: en Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Se puede ejecutar más de una vez sin romper nada.

-- ── Administradores (quién aprueba las cuentas) ───────────────────────
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- Nadie lee ni escribe esta tabla desde la app; solo la consultan las funciones de abajo.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- ── Perfiles: una fila por cuenta registrada ───────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  requested_role text not null default 'student' check (requested_role in ('student', 'family', 'tutor')),
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  role text check (role in ('student', 'family', 'tutor', 'coordination')),
  person_id text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.profiles enable row level security;

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.profiles where id = auth.uid() and status = 'approved');
$$;

drop policy if exists "leer mi perfil o admin" on public.profiles;
create policy "leer mi perfil o admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists "solo admin cambia perfiles" on public.profiles;
create policy "solo admin cambia perfiles" on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "solo admin borra perfiles" on public.profiles;
create policy "solo admin borra perfiles" on public.profiles for delete
  using (public.is_admin());

-- Al registrarse alguien, se crea su perfil "pendiente" con lo que puso en el formulario
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, requested_role, note)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'requested_role', ''), 'student'),
    nullif(new.raw_user_meta_data ->> 'note', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Datos de la app (eventos, solicitudes, mensajes…) ─────────────────
-- Cada elemento es una fila: kind = colección (events, messages…), id = su identificador.
create table if not exists public.items (
  kind text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);
alter table public.items enable row level security;
drop policy if exists "cuentas aprobadas leen" on public.items;
create policy "cuentas aprobadas leen" on public.items for select using (public.is_approved());
drop policy if exists "cuentas aprobadas escriben" on public.items;
create policy "cuentas aprobadas escriben" on public.items for insert with check (public.is_approved());
drop policy if exists "cuentas aprobadas actualizan" on public.items;
create policy "cuentas aprobadas actualizan" on public.items for update using (public.is_approved()) with check (public.is_approved());
drop policy if exists "cuentas aprobadas borran" on public.items;
create policy "cuentas aprobadas borran" on public.items for delete using (public.is_approved());

-- Cambios en tiempo real (lo que hace uno le aparece a los demás al momento)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'items') then
    alter publication supabase_realtime add table public.items;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'profiles') then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;

-- ── Archivos de la carpeta de documentos ──────────────────────────────
insert into storage.buckets (id, name, public) values ('docs', 'docs', false) on conflict (id) do nothing;
drop policy if exists "docs leer aprobados" on storage.objects;
create policy "docs leer aprobados" on storage.objects for select using (bucket_id = 'docs' and public.is_approved());
drop policy if exists "docs subir aprobados" on storage.objects;
create policy "docs subir aprobados" on storage.objects for insert with check (bucket_id = 'docs' and public.is_approved());
drop policy if exists "docs borrar aprobados" on storage.objects;
create policy "docs borrar aprobados" on storage.objects for delete using (bucket_id = 'docs' and public.is_approved());
