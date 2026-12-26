-- Módulo Stock: cuánto hay de cada producto y por qué cambió.
--
-- Caja no conoce a Stock: dos triggers escuchan las ventas y descuentan o devuelven.
-- Corren en la misma transacción que la venta, así que se guarda todo o nada.

create type public.stock_reason as enum ('venta', 'anulacion', 'ingreso', 'conteo');

-- Un producto sin fila acá no lleva stock: se vende igual y no se descuenta nada.
create table public.stock_levels (
  product_id uuid primary key references public.products (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- Puede quedar negativo: si el producto está en el mostrador se vende, aunque la
  -- cuenta esté mal. El número negativo avisa que hay que contar de nuevo.
  quantity numeric(12, 3) not null default 0,
  -- Con esta cantidad o menos, avisa que queda poco. Sin valor, avisa al llegar a cero.
  min_quantity numeric(12, 3) check (min_quantity >= 0)
);
create index stock_levels_organization_id_idx on public.stock_levels (organization_id);

-- El historial. La suma de los movimientos de un producto da lo que hay.
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  reason public.stock_reason not null,
  -- Positiva si entró, negativa si salió.
  quantity numeric(12, 3) not null check (quantity <> 0),
  sale_id uuid references public.sales (id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null
);
create index stock_movements_product_id_idx
  on public.stock_movements (product_id, created_at desc);
create index stock_movements_organization_id_idx on public.stock_movements (organization_id);
create index stock_movements_sale_id_idx on public.stock_movements (sale_id);

alter table public.stock_levels enable row level security;
alter table public.stock_movements enable row level security;

-- La cantidad solo cambia con las funciones de abajo, para que siempre quede el movimiento.
grant select on public.stock_levels, public.stock_movements to authenticated;
grant update (min_quantity) on public.stock_levels to authenticated;

create policy "Ver el stock" on public.stock_levels
  for select to authenticated
  using (private.has_module(organization_id, 'stock'));
create policy "Cambiar el aviso de poco stock" on public.stock_levels
  for update to authenticated
  using (private.has_module(organization_id, 'stock'))
  with check (private.has_module(organization_id, 'stock'));
create policy "Ver los movimientos de stock" on public.stock_movements
  for select to authenticated
  using (private.has_module(organization_id, 'stock'));

-- Suma o resta y deja el movimiento. No hace nada si el producto no lleva stock.
-- No verifica permisos: solo la llaman las funciones de este archivo, que ya lo hicieron.
create function private.move_stock(
  p_product_id uuid,
  p_quantity numeric,
  p_reason public.stock_reason,
  p_sale_id uuid default null
)
returns void
language sql
set search_path = ''
as $$
  with moved as (
    update public.stock_levels
    set quantity = quantity + p_quantity
    where product_id = p_product_id and p_quantity <> 0
    returning product_id, organization_id
  )
  insert into public.stock_movements (product_id, organization_id, reason, quantity, sale_id)
  select product_id, organization_id, p_reason, p_quantity, p_sale_id
  from moved;
$$;

-- Ventas ---------------------------------------------------------------------
create function private.take_sold_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.has_module(new.organization_id, 'stock') then
    perform private.move_stock(new.product_id, -new.quantity, 'venta', new.sale_id);
  end if;
  return null;
end;
$$;

create trigger take_sold_stock
after insert on public.sale_items
for each row execute function private.take_sold_stock();

-- Devuelve lo que esa venta descontó, y no lo que vendió: si el producto no llevaba
-- stock ese día, no hay nada para devolver.
create function private.return_voided_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  movement record;
begin
  for movement in
    select product_id, quantity
    from public.stock_movements
    where sale_id = new.id and reason = 'venta'
    order by product_id
  loop
    perform private.move_stock(movement.product_id, -movement.quantity, 'anulacion', new.id);
  end loop;
  return null;
end;
$$;

create trigger return_voided_stock
after update of voided_at on public.sales
for each row
when (old.voided_at is null and new.voided_at is not null)
execute function private.return_voided_stock();

-- Operaciones ----------------------------------------------------------------
create function private.require_stock_product(p_product_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  org_id uuid;
begin
  select organization_id into org_id
  from public.products
  where id = p_product_id and archived_at is null;
  if not found or not private.has_module(org_id, 'stock') then
    raise exception 'Sin permiso para cambiar el stock de este producto' using errcode = '42501';
  end if;
  return org_id;
end;
$$;

-- Llegó mercadería: suma a lo que había.
create function public.add_stock(p_product_id uuid, p_quantity numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_stock_product(p_product_id);
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad tiene que ser más que cero' using errcode = '23514';
  end if;
  perform private.move_stock(p_product_id, p_quantity, 'ingreso');
end;
$$;

-- Se contó lo que hay: reemplaza la cantidad. La primera vez, empieza a llevar el stock.
create function public.count_stock(p_product_id uuid, p_quantity numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org_id uuid := private.require_stock_product(p_product_id);
  current_quantity numeric;
begin
  if p_quantity is null or p_quantity < 0 then
    raise exception 'La cantidad no puede ser negativa' using errcode = '23514';
  end if;

  insert into public.stock_levels (product_id, organization_id)
  values (p_product_id, org_id)
  on conflict (product_id) do nothing;

  -- Bloquea la fila: una venta al mismo tiempo espera, y la diferencia sale bien.
  select quantity into current_quantity
  from public.stock_levels
  where product_id = p_product_id
  for update;

  perform private.move_stock(p_product_id, p_quantity - current_quantity, 'conteo');
end;
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.add_stock(uuid, numeric),
  public.count_stock(uuid, numeric)
from public, anon;
grant execute on function
  public.add_stock(uuid, numeric),
  public.count_stock(uuid, numeric)
to authenticated;
