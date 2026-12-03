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

-- ── Cuentas creadas por el administrador (usuario y contraseña) ───────
-- No hay registro abierto: el administrador crea cada acceso desde la app.
-- El "usuario" se guarda como correo interno usuario@essplanner.example (no se envía ningún correo).
create extension if not exists pgcrypto with schema extensions;

create or replace function public.admin_create_account(p_username text, p_password text, p_full_name text, p_role text, p_person text)
returns uuid language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_username)) || '@essplanner.example';
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if p_role not in ('student', 'family', 'tutor', 'coordination') then raise exception 'bad_role'; end if;
  if length(p_password) < 8 then raise exception 'short_password'; end if;
  if lower(trim(p_username)) !~ '^[a-z0-9._-]{3,40}$' then raise exception 'bad_username'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'username_taken'; end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', p_full_name), now(), now(),
    '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());

  -- El perfil lo crea el disparador; aquí se aprueba y se asigna
  insert into public.profiles (id, email, full_name, requested_role, status, role, person_id, decided_at)
  values (v_id, v_email, p_full_name, case when p_role = 'coordination' then 'tutor' else p_role end, 'approved', p_role, nullif(p_person, ''), now())
  on conflict (id) do update set status = 'approved', role = excluded.role, person_id = excluded.person_id,
    full_name = excluded.full_name, decided_at = now();
  return v_id;
end;
$$;

create or replace function public.admin_set_password(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if length(p_password) < 8 then raise exception 'short_password'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now() where id = p_user;
end;
$$;

create or replace function public.admin_delete_account(p_user uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if p_user = auth.uid() then raise exception 'cannot_delete_self'; end if;
  delete from auth.users where id = p_user;
end;
$$;

revoke all on function public.admin_create_account(text, text, text, text, text) from public, anon;
revoke all on function public.admin_set_password(uuid, text) from public, anon;
revoke all on function public.admin_delete_account(uuid) from public, anon;
grant execute on function public.admin_create_account(text, text, text, text, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_delete_account(uuid) to authenticated;
