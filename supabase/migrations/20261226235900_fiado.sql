-- Módulo Fiado: cuánto debe cada cliente y por qué.
--
-- Caja no conoce a Fiado: una venta fiada es una venta con un cobro "fiado", y un trigger
-- lo anota en la cuenta del cliente. Corre en la misma transacción que la venta.

-- Postgres no deja usar un valor nuevo en la misma transacción que lo agrega. En este
-- archivo solo aparece adentro de funciones plpgsql, que recién se leen al ejecutarse.
alter type public.payment_method add value 'fiado';

create type public.credit_reason as enum ('venta', 'anotado', 'pago');

-- La libreta. Lo que debe un cliente es la suma de sus movimientos sin anular.
create table public.credit_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id),
  reason public.credit_reason not null,
  -- Positivo si se le fió, negativo si pagó.
  amount numeric(12, 2) not null,
  description text check (char_length(description) between 1 and 200),
  -- La venta que se fió.
  sale_id uuid unique references public.sales (id) on delete cascade,
  -- Cómo pagó, y en qué caja entró la plata. Sin caja si el negocio no usa ese módulo.
  method public.payment_method,
  session_id uuid references public.cash_sessions (id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  -- Un movimiento no se borra: se anula, y queda el historial.
  voided_at timestamptz,
  voided_by uuid references auth.users (id) on delete set null,
  constraint credit_movements_amount_sign check (
    case when reason = 'pago' then amount < 0 else amount > 0 end
  ),
  constraint credit_movements_reason_data check (
    (reason = 'venta') = (sale_id is not null)
    and (reason = 'pago') = (method is not null)
    and (reason = 'pago' or session_id is null)
  )
);
create index credit_movements_customer_id_idx
  on public.credit_movements (customer_id, created_at desc);
create index credit_movements_organization_id_idx on public.credit_movements (organization_id);
create index credit_movements_session_id_idx on public.credit_movements (session_id);

-- Solo se escribe con las funciones de abajo y con las ventas.
alter table public.credit_movements enable row level security;
grant select on public.credit_movements to authenticated;

create policy "Ver la libreta" on public.credit_movements
  for select to authenticated
  using (private.has_module(organization_id, 'fiado'));
-- Lo que entró en una caja se ve con ella, aunque después se apague Fiado: si no, el
-- efectivo que tiene que haber dejaría de coincidir.
create policy "Ver los pagos que entraron en una caja" on public.credit_movements
  for select to authenticated
  using (session_id is not null and private.has_module(organization_id, 'caja'));

-- Consultas ------------------------------------------------------------------
-- Corren con los permisos de quien pregunta, así que la seguridad por fila sigue valiendo.

-- Los clientes con algo anotado y cuánto deben. Incluye a los que se sacaron de la lista
-- de Clientes: la deuda sigue existiendo. Negativo es saldo a favor.
create function public.customer_balances(p_organization_id uuid)
returns table (customer_id uuid, name text, balance numeric)
language sql
stable
set search_path = ''
as $$
  select c.id, c.name, sum(m.amount)
  from public.credit_movements m
  join public.customers c on c.id = m.customer_id
  where m.organization_id = p_organization_id and m.voided_at is null
  group by c.id;
$$;

create function public.customer_balance(p_customer_id uuid)
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(amount), 0)
  from public.credit_movements
  where customer_id = p_customer_id and voided_at is null;
$$;

-- Cuánto le deben al negocio. Un saldo a favor no achica lo que deben los demás.
create function public.credit_total(p_organization_id uuid)
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(balance), 0)
  from public.customer_balances(p_organization_id)
  where balance > 0;
$$;

-- Caja -----------------------------------------------------------------------
-- Lo que se cobró de deudas en una caja. Es plata que entra, pero no es una venta.
create function public.cash_session_credit_payments(p_session_id uuid)
returns table (method public.payment_method, amount numeric)
language sql
stable
set search_path = ''
as $$
  select m.method, sum(-m.amount)
  from public.credit_movements m
  where m.session_id = p_session_id and m.voided_at is null
  group by m.method
  order by m.method;
$$;

-- Igual que antes, y el efectivo que tiene que haber suma los pagos de deudas.
create or replace function public.cash_session_totals(p_session_id uuid)
returns table (sales_count bigint, sales_total numeric, expected_amount numeric)
language sql
stable
set search_path = ''
as $$
  select
    (select count(*) from public.sales v
      where v.session_id = s.id and v.voided_at is null),
    (select coalesce(sum(v.total), 0) from public.sales v
      where v.session_id = s.id and v.voided_at is null),
    s.opening_amount + (
      select coalesce(sum(p.amount), 0)
      from public.payments p
      join public.sales v on v.id = p.sale_id
      where v.session_id = s.id and v.voided_at is null and p.method = 'efectivo')
    + (
      select coalesce(sum(c.amount), 0)
      from public.cash_session_credit_payments(s.id) c
      where c.method = 'efectivo')
  from public.cash_sessions s
  where s.id = p_session_id;
$$;

-- Ventas ---------------------------------------------------------------------
-- Errores propios: MC001 y MC002 (ver la migración de Caja) y
--   MC004  falta decir a quién se le fía
--   MC005  el pago es más de lo que debe

create function private.record_credit_sale()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer_id uuid;
begin
  if new.method <> 'fiado' then
    return null;
  end if;
  if not private.has_module(new.organization_id, 'fiado') then
    raise exception 'Este negocio no usa Fiado' using errcode = '42501';
  end if;

  select customer_id into buyer_id from public.sales where id = new.sale_id;
  if buyer_id is null then
    raise exception 'Falta el cliente al que se le fía' using errcode = 'MC004';
  end if;

  insert into public.credit_movements (organization_id, customer_id, reason, amount, sale_id)
  values (new.organization_id, buyer_id, 'venta', new.amount, new.sale_id);
  return null;
end;
$$;

create trigger record_credit_sale
after insert on public.payments
for each row execute function private.record_credit_sale();

-- Si el cliente ya había pagado esa venta, le queda saldo a favor.
create function private.void_credit_sale()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.credit_movements
  set voided_at = new.voided_at, voided_by = new.voided_by
  where sale_id = new.id;
  return null;
end;
$$;

create trigger void_credit_sale
after update of voided_at on public.sales
for each row
when (old.voided_at is null and new.voided_at is not null)
execute function private.void_credit_sale();

-- Operaciones ----------------------------------------------------------------
-- Anota una deuda que no es una venta de Caja: lo que ya debía, o un negocio sin Caja.
create function public.add_credit(
  p_customer_id uuid,
  p_amount numeric,
  p_description text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  customer public.customers;
begin
  select * into customer from public.customers where id = p_customer_id;
  if not found or not private.has_module(customer.organization_id, 'fiado') then
    raise exception 'Sin permiso para fiarle a este cliente' using errcode = '42501';
  end if;
  if customer.archived_at is not null then
    raise exception 'El cliente ya no está en la lista' using errcode = 'MC002';
  end if;

  insert into public.credit_movements (organization_id, customer_id, reason, amount, description)
  values (customer.organization_id, customer.id, 'anotado', p_amount, p_description);
end;
$$;

-- El cliente paga todo o una parte. Si el negocio usa Caja, la plata entra en la que
-- está abierta.
create function public.register_credit_payment(
  p_customer_id uuid,
  p_amount numeric,
  p_method public.payment_method
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org_id uuid;
  open_session_id uuid;
begin
  select organization_id into org_id from public.customers where id = p_customer_id;
  if not found or not private.has_module(org_id, 'fiado') then
    raise exception 'Sin permiso para cobrarle a este cliente' using errcode = '42501';
  end if;
  if p_method = 'fiado' then
    raise exception 'Una deuda no se paga fiando' using errcode = '23514';
  end if;

  -- Dos pagos a la vez del mismo cliente esperan su turno: si no, los dos verían la deuda
  -- entera y podrían cobrarla dos veces.
  perform 1 from public.customers where id = p_customer_id for no key update;
  if p_amount > public.customer_balance(p_customer_id) then
    raise exception 'El pago es más de lo que debe' using errcode = 'MC005';
  end if;

  if private.has_module(org_id, 'caja') then
    -- "for share" hace esperar al cierre, igual que al vender.
    select id into open_session_id
    from public.cash_sessions
    where organization_id = org_id and closed_at is null
    for share;
    if not found then
      raise exception 'La caja no está abierta' using errcode = 'MC001';
    end if;
  end if;

  insert into public.credit_movements
    (organization_id, customer_id, reason, amount, method, session_id)
  values (org_id, p_customer_id, 'pago', -p_amount, p_method, open_session_id);
end;
$$;

-- Solo el dueño. Lo fiado en una venta se anula con la venta, y un pago, mientras su caja
-- siga abierta: un cierre no cambia después.
create function public.void_credit_movement(p_movement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  movement public.credit_movements;
begin
  select * into movement from public.credit_movements where id = p_movement_id;
  if not found
    or not private.has_module(movement.organization_id, 'fiado')
    or not private.is_org_admin(movement.organization_id)
    or movement.reason = 'venta'
  then
    raise exception 'Sin permiso para anular este movimiento' using errcode = '42501';
  end if;

  if movement.session_id is not null then
    perform 1 from public.cash_sessions
    where id = movement.session_id and closed_at is null
    for share;
    if not found then
      raise exception 'La caja de este pago ya se cerró' using errcode = 'MC001';
    end if;
  end if;

  update public.credit_movements
  set voided_at = now(), voided_by = auth.uid()
  where id = p_movement_id and voided_at is null;
end;
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.customer_balances(uuid),
  public.customer_balance(uuid),
  public.credit_total(uuid),
  public.cash_session_credit_payments(uuid),
  public.add_credit(uuid, numeric, text),
  public.register_credit_payment(uuid, numeric, public.payment_method),
  public.void_credit_movement(uuid)
from public, anon;
grant execute on function
  public.customer_balances(uuid),
  public.customer_balance(uuid),
  public.credit_total(uuid),
  public.cash_session_credit_payments(uuid),
  public.add_credit(uuid, numeric, text),
  public.register_credit_payment(uuid, numeric, public.payment_method),
  public.void_credit_movement(uuid)
to authenticated;
