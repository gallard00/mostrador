-- Alta de un negocio y cambio de sus módulos, cada uno en una sola transacción.
--
-- Son SECURITY INVOKER (lo normal en Postgres): corren con los permisos de quien
-- las llama, así que las políticas de las tablas ya las limitan al superadmin.

-- Deja prendidos los módulos pedidos, más los que estos necesitan, y apaga el resto.
create function public.set_organization_modules(p_organization_id uuid, p_module_keys text[])
returns void
language plpgsql
set search_path = ''
as $$
begin
  -- Primero se apaga y después se prende: apagar un módulo arrastra a los que
  -- dependen de él, y así lo pedido siempre queda prendido.
  update public.organization_modules
  set enabled = false
  where organization_id = p_organization_id
    and enabled
    and module_key <> all (p_module_keys);

  insert into public.organization_modules (organization_id, module_key, enabled)
  select distinct p_organization_id, module_key, true
  from unnest(p_module_keys) as module_key
  on conflict (organization_id, module_key) do update set enabled = true
    where not organization_modules.enabled;
end;
$$;

create function public.create_organization(
  p_name text,
  p_slug text,
  p_business_type public.business_type,
  p_module_keys text[],
  p_owner_id uuid
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.organizations (name, slug, business_type)
  values (p_name, p_slug, p_business_type)
  returning id into new_id;

  perform public.set_organization_modules(new_id, p_module_keys);

  insert into public.memberships (user_id, organization_id, role)
  values (p_owner_id, new_id, 'admin');

  return new_id;
end;
$$;

revoke execute on function
  public.set_organization_modules(uuid, text[]),
  public.create_organization(text, text, public.business_type, text[], uuid)
from public, anon;
grant execute on function
  public.set_organization_modules(uuid, text[]),
  public.create_organization(text, text, public.business_type, text[], uuid)
to authenticated;
