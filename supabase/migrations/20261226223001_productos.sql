-- Módulo Productos, y la venta con productos en Caja.

create type public.product_unit as enum ('unidad', 'kilo');

create table public.products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  -- El precio es por unidad o por kilo.
  unit public.product_unit not null default 'unidad',
  price numeric(12, 2) not null check (price > 0),
  created_at timestamptz not null default now(),
  -- Un producto no se borra, se saca de la lista: puede estar en ventas viejas.
  archived_at timestamptz
);
create index products_organization_id_name_idx on public.products (organization_id, name);

alter table public.products enable row level security;
grant select on public.products to authenticated;
grant insert (organization_id, name, unit, price) on public.products to authenticated;
grant update (name, unit, price, archived_at) on public.products to authenticated;

create policy "Operar productos" on public.products
  for all to authenticated
  using (private.has_module(organization_id, 'productos'))
  with check (private.has_module(organization_id, 'productos'));

-- Qué se llevó el cliente en cada venta. Copia el nombre y el precio de ese momento:
-- si después cambian, la venta vieja no.
create table public.sale_items (
  sale_id uuid not null references public.sales (id) on delete cascade,
  product_id uuid not null references public.products (id),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  unit public.product_unit not null,
  unit_price numeric(12, 2) not null,
  quantity numeric(12, 3) not null check (quantity > 0),
  primary key (sale_id, product_id)
);
create index sale_items_product_id_idx on public.sale_items (product_id);
create index sale_items_organization_id_idx on public.sale_items (organization_id);

-- Solo se escribe con register_sale, igual que las ventas y los cobros.
alter table public.sale_items enable row level security;
grant select on public.sale_items to authenticated;
create policy "Ver los productos vendidos" on public.sale_items
  for select to authenticated
  using (private.has_module(organization_id, 'caja'));

-- La venta suma los productos. Agregar un parámetro crea otra función, así que se borra
-- la anterior. El nuevo es opcional: vender solo por monto sigue funcionando igual.
drop function public.register_sale(uuid, jsonb, uuid, text);

-- Cobra una venta en la caja abierta.
--   p_payments: [{"method": "efectivo", "amount": 1500}]
--   p_items:    [{"product_id": "…", "quantity": 2}]
-- El total es lo que se cobró, no la suma de los productos: puede haber un descuento
-- o algo que no está cargado.
-- Errores propios: MC001 y MC002 (ver la migración de Caja) y
--   MC003  un producto no existe o ya no está en la lista
create function public.register_sale(
  p_organization_id uuid,
  p_payments jsonb,
  p_customer_id uuid default null,
  p_description text default null,
  p_items jsonb default '[]'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  open_session_id uuid;
  new_sale_id uuid;
  items_saved integer;
begin
  if not private.has_module(p_organization_id, 'caja') then
    raise exception 'Sin permiso para vender en este negocio' using errcode = '42501';
  end if;

  -- "for share" deja vender a varios a la vez, pero hace esperar al cierre: así
  -- ninguna venta entra en una caja que se está cerrando.
  select id into open_session_id
  from public.cash_sessions
  where organization_id = p_organization_id and closed_at is null
  for share;
  if not found then
    raise exception 'La caja no está abierta' using errcode = 'MC001';
  end if;

  if p_customer_id is not null and not (
    private.has_module(p_organization_id, 'clientes')
    and exists (
      select 1 from public.customers
      where id = p_customer_id
        and organization_id = p_organization_id
        and archived_at is null
    )
  ) then
    raise exception 'El cliente no existe' using errcode = 'MC002';
  end if;

  insert into public.sales (organization_id, session_id, customer_id, description, total)
  select p_organization_id, open_session_id, p_customer_id, p_description, sum(amount)
  from jsonb_to_recordset(p_payments) as payment (amount numeric(12, 2))
  returning id into new_sale_id;

  insert into public.payments (sale_id, organization_id, method, amount)
  select new_sale_id, p_organization_id, payment.method, payment.amount
  from jsonb_to_recordset(p_payments)
    as payment (method public.payment_method, amount numeric(12, 2));

  -- Ordenados: dos ventas a la vez descuentan el stock en el mismo orden y no se
  -- traban entre sí.
  insert into public.sale_items
    (sale_id, product_id, organization_id, name, unit, unit_price, quantity)
  select new_sale_id, p.id, p_organization_id, p.name, p.unit, p.price, item.quantity
  from jsonb_to_recordset(p_items) as item (product_id uuid, quantity numeric(12, 3))
  join public.products p on p.id = item.product_id
  where p.organization_id = p_organization_id
    and p.archived_at is null
    and private.has_module(p_organization_id, 'productos')
  order by p.id;
  get diagnostics items_saved = row_count;
  if items_saved <> jsonb_array_length(p_items) then
    raise exception 'Un producto no existe' using errcode = 'MC003';
  end if;

  return new_sale_id;
end;
$$;

revoke execute on function public.register_sale(uuid, jsonb, uuid, text, jsonb) from public, anon;
grant execute on function public.register_sale(uuid, jsonb, uuid, text, jsonb) to authenticated;
