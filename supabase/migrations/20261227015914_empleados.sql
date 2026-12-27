-- Empleados: el dueño los suma, les corta el acceso y se los devuelve.

-- Al empleado que se va se le corta el acceso en lugar de borrarlo: así las cajas, las
-- ventas y los fiados conservan quién los hizo, y si vuelve entra con la misma cuenta.
alter table public.memberships add column active boolean not null default true;

-- Sin acceso equivale a no pertenecer. Todos los permisos salen de estas tres
-- funciones, así que alcanza con que ellas miren la columna. Lo demás no cambia.
create or replace function private.is_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org_id and m.user_id = (select auth.uid()) and m.active
  );
$$;

create or replace function private.is_org_admin(org_id uuid)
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
      and m.active
  );
$$;

create or replace function private.has_module(org_id uuid, module_key text)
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
      and m.active
      and o.status = 'activo'
      and om.module_key = has_module.module_key
      and om.enabled
  );
$$;

create function private.require_org_admin(p_organization_id uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.is_org_admin(p_organization_id)
    or not exists (
      select 1 from public.organizations
      where id = p_organization_id and status = 'activo'
    )
  then
    raise exception 'Sin permiso para administrar empleados' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function private.require_org_admin(uuid) from public, anon;

-- Si la cuenta sirve para algo más que este negocio. El dueño le puede generar otra
-- contraseña, así que si la cuenta abriera otro negocio, o el panel de superadmin,
-- podría entrar ahí con ella.
create function private.belongs_elsewhere(p_organization_id uuid, p_user_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships
    where user_id = p_user_id and organization_id <> p_organization_id
  ) or exists (
    select 1 from auth.users
    where id = p_user_id and raw_app_meta_data ->> 'role' = 'superadmin'
  );
$$;
revoke execute on function private.belongs_elsewhere(uuid, uuid) from public, anon;

create function public.add_employee(p_organization_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_org_admin(p_organization_id);
  if private.belongs_elsewhere(p_organization_id, p_user_id) then
    raise exception 'La cuenta no es solo de este negocio' using errcode = '42501';
  end if;

  insert into public.memberships (user_id, organization_id, role)
  values (p_user_id, p_organization_id, 'empleado');
end;
$$;

create function public.set_employee_access(
  p_organization_id uuid,
  p_user_id uuid,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_org_admin(p_organization_id);

  -- Solo empleados: un dueño no se puede dejar afuera a sí mismo ni a otro dueño.
  update public.memberships
  set active = p_active
  where organization_id = p_organization_id and user_id = p_user_id and role = 'empleado';
  if not found then
    raise exception 'No es un empleado de este negocio' using errcode = '42501';
  end if;
end;
$$;

-- La contraseña la cambia Auth con la clave secreta, que no controla permisos: la
-- Server Action pregunta acá antes de usarla.
create function public.can_reset_employee_password(p_organization_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_org_admin(p_organization_id)
    and exists (
      select 1
      from public.memberships m
      join public.organizations o on o.id = m.organization_id
      where m.organization_id = p_organization_id
        and m.user_id = p_user_id
        and m.role = 'empleado'
        and m.active
        and o.status = 'activo'
    )
    and not private.belongs_elsewhere(p_organization_id, p_user_id);
$$;

revoke execute on function
  public.add_employee(uuid, uuid),
  public.set_employee_access(uuid, uuid, boolean),
  public.can_reset_employee_password(uuid, uuid)
from public, anon;
grant execute on function
  public.add_employee(uuid, uuid),
  public.set_employee_access(uuid, uuid, boolean),
  public.can_reset_employee_password(uuid, uuid)
to authenticated;
