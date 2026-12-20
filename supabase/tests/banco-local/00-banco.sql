-- Banco de prueba local que replica las funciones REALES de la nube (copiadas en sólo lectura) para probar 10-venta-rubros.sql
do $$ begin create role authenticated; create role anon; exception when duplicate_object then null; end $$;
create schema auth; create schema extensions;
create extension pgcrypto with schema extensions;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub','')::uuid $$;
grant usage on schema auth, extensions, public to authenticated;
create table public.tenants (id uuid primary key default gen_random_uuid(), nombre text not null, perms jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create table public.miembros (user_id uuid primary key references auth.users(id), tenant_id uuid not null references public.tenants(id), nombre text not null, correo text not null, rol text not null, activo boolean not null default true, cambiar boolean not null default false, created_at timestamptz not null default now());
create sequence public.registros_seq;
create table public.registros (tenant_id uuid not null references public.tenants(id), col text not null, id text not null, data jsonb not null, v int not null default 1, seq bigint not null default nextval('public.registros_seq'), updated_at timestamptz not null default now(), updated_by uuid, borrado boolean not null default false, primary key (tenant_id, col, id));
create table public.colecciones (col text primary key, lectura text[] not null, escritura text[] not null, solo_agregar boolean not null default false, congela_cerradas boolean not null default false, sin_borrar boolean not null default false);
create table public.solicitudes_publicas (id uuid primary key default gen_random_uuid(), tenant_id uuid not null, tipo text, payload jsonb, leg text, nonce text, estado text default 'pendiente', created_at timestamptz default now());
create table public.respaldo_registros (respaldo_id bigserial primary key, respaldo_ts timestamptz not null default now(), motivo text not null, tenant_id uuid not null, col text not null, id text not null, data jsonb not null, v int, borrado boolean);
create function public._audit_srv(p_tenant uuid, p_uid uuid, p_accion text, p_detalle text) returns void language sql as $$ select null::void $$;
