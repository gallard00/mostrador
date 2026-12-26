-- Módulo Caja: apertura, ventas con sus cobros y cierre.
--
-- Vender, anular y cerrar tocan más de una fila y dependen de que la caja esté
-- abierta. Por eso no hay permiso para escribir esas tablas: solo se cambian con
-- las funciones de abajo, que verifican el permiso adentro.

create type public.payment_method as enum
  ('efectivo', 'transferencia', 'qr', 'debito', 'credito');

-- Tablas ---------------------------------------------------------------------
-- Una caja va desde que se abre hasta que se cierra.
create table public.cash_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  opened_at timestamptz not null default now(),
  opened_by uuid default auth.uid() references auth.users (id) on delete set null,
  opening_amount numeric(12, 2) not null check (opening_amount >= 0),
  closed_at timestamptz,
  closed_by uuid references auth.users (id) on delete set null,
  -- El efectivo que tenía que haber y el que se contó.
  expected_amount numeric(12, 2),
  counted_amount numeric(12, 2) check (counted_amount >= 0),
  -- Negativa si faltó plata, positiva si sobró.
  difference numeric(12, 2) generated always as (counted_amount - expected_amount) stored,
  constraint cash_sessions_closed_complete check (
    num_nulls(closed_at, expected_amount, counted_amount) in (0, 3)
  )
);
create index cash_sessions_organization_id_idx
  on public.cash_sessions (organization_id, opened_at desc);
-- Una sola caja abierta por negocio, aunque dos personas toquen "Abrir" a la vez.
create unique index cash_sessions_one_open_idx
  on public.cash_sessions (organization_id) where closed_at is null;

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  session_id uuid not null references public.cash_sessions (id) on delete cascade,
  customer_id uuid references public.customers (id),
  description text check (char_length(description) between 1 and 200),
  total numeric(12, 2) not null check (total > 0),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  -- Una venta no se borra: se anula, y queda el historial.
  voided_at timestamptz,
  voided_by uuid references auth.users (id) on delete set null
);
create index sales_session_id_idx on public.sales (session_id, created_at desc);
create index sales_organization_id_idx on public.sales (organization_id);
create index sales_customer_id_idx on public.sales (customer_id);

-- Cómo se cobró cada venta. Puede ser una parte en efectivo y otra por transferencia.
create table public.payments (
  sale_id uuid not null references public.sales (id) on delete cascade,
  method public.payment_method not null,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  primary key (sale_id, method)
);
create index payments_organization_id_idx on public.payments (organization_id);

-- Seguridad por fila ---------------------------------------------------------
alter table public.cash_sessions enable row level security;
alter table public.sales enable row level security;
alter table public.payments enable row level security;

grant select on public.cash_sessions, public.sales, public.payments to authenticated;
-- Abrir es agregar una sola fila, así que no necesita una función.
grant insert (organization_id, opening_amount) on public.cash_sessions to authenticated;

create policy "Ver las cajas" on public.cash_sessions
  for select to authenticated
  using (private.has_module(organization_id, 'caja'));
create policy "Abrir la caja" on public.cash_sessions
  for insert to authenticated
  with check (private.has_module(organization_id, 'caja'));
create policy "Ver las ventas" on public.sales
  for select to authenticated
  using (private.has_module(organization_id, 'caja'));
create policy "Ver los cobros" on public.payments
  for select to authenticated
  using (private.has_module(organization_id, 'caja'));

-- Consultas ------------------------------------------------------------------
-- Las sumas se hacen acá y no en JavaScript. Corren con los permisos de quien
-- pregunta, así que la seguridad por fila sigue valiendo.

create function public.cash_session_totals(p_session_id uuid)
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
  from public.cash_sessions s
  where s.id = p_session_id;
$$;

create function public.cash_session_payments(p_session_id uuid)
returns table (method public.payment_method, amount numeric)
language sql
stable
set search_path = ''
as $$
  select p.method, sum(p.amount)
  from public.payments p
  join public.sales v on v.id = p.sale_id
  where v.session_id = p_session_id and v.voided_at is null
  group by p.method
  order by p.method;
$$;

-- Operaciones ----------------------------------------------------------------
-- Errores propios, para que la app muestre un mensaje claro:
--   MC001  la caja no está abierta
--   MC002  el cliente no existe o ya no está en la lista

-- Cobra una venta en la caja abierta. p_payments: [{"method": "efectivo", "amount": 1500}]
create function public.register_sale(
  p_organization_id uuid,
  p_payments jsonb,
  p_customer_id uuid default null,
  p_description text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  open_session_id uuid;
  new_sale_id uuid;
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

  return new_sale_id;
end;
$$;

-- Solo el dueño, y solo mientras la caja siga abierta: un cierre no cambia después.
create function public.void_sale(p_sale_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  sale public.sales;
begin
  select * into sale from public.sales where id = p_sale_id;
  if not found
    or not private.has_module(sale.organization_id, 'caja')
    or not private.is_org_admin(sale.organization_id)
  then
    raise exception 'Sin permiso para anular esta venta' using errcode = '42501';
  end if;

  perform 1 from public.cash_sessions
  where id = sale.session_id and closed_at is null
  for share;
  if not found then
    raise exception 'La caja de esta venta ya se cerró' using errcode = 'MC001';
  end if;

  update public.sales
  set voided_at = now(), voided_by = auth.uid()
  where id = p_sale_id and voided_at is null;
end;
$$;

-- Recibe la caja y no el negocio: una pantalla vieja no puede cerrar la caja siguiente.
create function public.close_cash_session(p_session_id uuid, p_counted_amount numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org_id uuid;
begin
  select organization_id into org_id from public.cash_sessions where id = p_session_id;
  if not found or not private.has_module(org_id, 'caja') then
    raise exception 'Sin permiso para cerrar esta caja' using errcode = '42501';
  end if;

  -- Espera a las ventas en curso, y recién después se suma.
  perform 1 from public.cash_sessions
  where id = p_session_id and closed_at is null
  for update;
  if not found then
    raise exception 'La caja ya se cerró' using errcode = 'MC001';
  end if;

  update public.cash_sessions
  set closed_at = now(),
      closed_by = auth.uid(),
      counted_amount = p_counted_amount,
      expected_amount = (select t.expected_amount from public.cash_session_totals(p_session_id) t)
  where id = p_session_id;
end;
$$;

revoke execute on function
  public.cash_session_totals(uuid),
  public.cash_session_payments(uuid),
  public.register_sale(uuid, jsonb, uuid, text),
  public.void_sale(uuid),
  public.close_cash_session(uuid, numeric)
from public, anon;
grant execute on function
  public.cash_session_totals(uuid),
  public.cash_session_payments(uuid),
  public.register_sale(uuid, jsonb, uuid, text),
  public.void_sale(uuid),
  public.close_cash_session(uuid, numeric)
to authenticated;
