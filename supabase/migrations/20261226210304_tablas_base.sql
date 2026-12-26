-- Tablas base: negocios, módulos y quién pertenece a cada negocio.

-- Permisos por defecto -------------------------------------------------------
-- Supabase le da a anon y authenticated acceso a toda tabla nueva de public.
-- Acá se invierte: cada migración habilita a mano lo que hace falta, así una
-- tabla sin seguridad por fila no queda expuesta por olvido.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- Las funciones auxiliares van en un esquema que la API no publica.
create schema private;
grant usage on schema private to authenticated, service_role;

-- Tablas ---------------------------------------------------------------------
create type public.business_type as enum
  ('mercado', 'almacen', 'kiosco', 'peluqueria', 'barberia', 'otro');
create type public.organization_status as enum ('activo', 'suspendido');
create type public.membership_role as enum ('admin', 'empleado');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  slug text not null unique
    constraint organizations_slug_format check (
      slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 50
    )
    -- "icons" se suma a la lista porque /icons/ ya es una carpeta pública de la app.
    constraint organizations_slug_reserved check (
      slug not in ('admin', 'api', 'login', 'www', 'app', 'auth', 'icons')
    ),
  business_type public.business_type not null,
  status public.organization_status not null default 'activo',
  logo_url text check (logo_url ~ '^https://'),
  primary_color text check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table public.modules (
  key text primary key check (key ~ '^[a-z]+(_[a-z]+)*$'),
  name text not null,
  depends_on text[] not null default '{}'
);

create table public.organization_modules (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  module_key text not null references public.modules (key),
  enabled boolean not null default true,
  primary key (organization_id, module_key)
);
create index organization_modules_module_key_idx on public.organization_modules (module_key);

create table public.memberships (
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  role public.membership_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, organization_id)
);
create index memberships_organization_id_idx on public.memberships (organization_id);

insert into public.modules (key, name, depends_on) values
  ('clientes', 'Clientes', '{}'),
  ('caja', 'Caja', '{}'),
  ('reportes', 'Reportes', '{}'),
  ('productos', 'Productos', '{}'),
  ('stock', 'Stock', '{productos}'),
  ('fiado', 'Fiado', '{clientes}'),
  ('turnos', 'Turnos', '{clientes}');

-- Dependencias entre módulos -------------------------------------------------
-- Activar un módulo activa los que necesita; desactivarlo desactiva los que
-- dependen de él. Cada cambio vuelve a disparar el trigger, así que también
-- resuelve dependencias en cadena.
create function private.sync_module_dependencies()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.enabled then
    insert into public.organization_modules (organization_id, module_key, enabled)
    select new.organization_id, dependency, true
    from public.modules m, unnest(m.depends_on) as dependency
    where m.key = new.module_key
    on conflict (organization_id, module_key) do update set enabled = true
      where not organization_modules.enabled;
  else
    update public.organization_modules om
    set enabled = false
    from public.modules m
    where om.organization_id = new.organization_id
      and om.module_key = m.key
      and om.enabled
      and new.module_key = any (m.depends_on);
  end if;
  return null;
end;
$$;

create trigger sync_module_dependencies
after insert or update of enabled on public.organization_modules
for each row execute function private.sync_module_dependencies();

-- Funciones de permisos ------------------------------------------------------
-- Las que leen memberships son SECURITY DEFINER: si no, la política de
-- memberships se llamaría a sí misma. Solo responden sobre el usuario actual.

create function private.is_superadmin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'superadmin', false);
$$;

create function private.is_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org_id and m.user_id = (select auth.uid())
  );
$$;

create function private.is_org_admin(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org_id
      and m.user_id = (select auth.uid())
      and m.role = 'admin'
  );
$$;

-- La condición de toda tabla de un módulo: el usuario pertenece al negocio, el
-- negocio está activo y el módulo está prendido.
create function private.has_module(org_id uuid, module_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    join public.organizations o on o.id = m.organization_id
    join public.organization_modules om on om.organization_id = o.id
    where o.id = has_module.org_id
      and m.user_id = (select auth.uid())
      and o.status = 'activo'
      and om.module_key = has_module.module_key
      and om.enabled
  );
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.is_superadmin(),
  private.is_member(uuid),
  private.is_org_admin(uuid),
  private.has_module(uuid, text)
to authenticated, service_role;

-- Seguridad por fila ---------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.modules enable row level security;
alter table public.organization_modules enable row level security;
alter table public.memberships enable row level security;

-- Las tablas nacen sin permisos para anon y authenticated (ver arriba).
-- Nadie borra negocios desde la app: se suspenden.
grant select, insert, update on public.organizations to authenticated;
grant select on public.modules to authenticated;
grant select, insert, update on public.organization_modules to authenticated;
grant select, insert, update, delete on public.memberships to authenticated;

-- Un miembro ve su negocio aunque esté suspendido, para poder mostrarle el aviso.
create policy "Ver los negocios propios" on public.organizations
  for select to authenticated
  using ((select private.is_superadmin()) or private.is_member(id));
create policy "El superadmin crea negocios" on public.organizations
  for insert to authenticated
  with check ((select private.is_superadmin()));
create policy "El superadmin edita negocios" on public.organizations
  for update to authenticated
  using ((select private.is_superadmin()))
  with check ((select private.is_superadmin()));

-- El catálogo solo cambia por migración, junto con el código del módulo.
create policy "Ver el catálogo de módulos" on public.modules
  for select to authenticated
  using (true);

create policy "Ver los módulos del negocio propio" on public.organization_modules
  for select to authenticated
  using ((select private.is_superadmin()) or private.is_member(organization_id));
create policy "El superadmin agrega módulos" on public.organization_modules
  for insert to authenticated
  with check ((select private.is_superadmin()));
create policy "El superadmin prende y apaga módulos" on public.organization_modules
  for update to authenticated
  using ((select private.is_superadmin()))
  with check ((select private.is_superadmin()));

create policy "Ver la membresía propia o las del negocio que administra" on public.memberships
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_superadmin())
    or private.is_org_admin(organization_id)
  );
create policy "El superadmin agrega miembros" on public.memberships
  for insert to authenticated
  with check ((select private.is_superadmin()));
create policy "El superadmin edita miembros" on public.memberships
  for update to authenticated
  using ((select private.is_superadmin()))
  with check ((select private.is_superadmin()));
create policy "El superadmin quita miembros" on public.memberships
  for delete to authenticated
  using ((select private.is_superadmin()));
