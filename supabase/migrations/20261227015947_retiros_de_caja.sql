-- Retiros de Caja: efectivo que sale sin ser una venta, como pagarle a un proveedor.
--
-- El efectivo que tiene que haber los descuenta, así el cierre no da faltante.

create table public.cash_withdrawals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  session_id uuid not null references public.cash_sessions (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  -- Para qué fue. Es obligatorio: sin eso, nadie se acuerda al revisar el cierre.
  description text not null check (char_length(description) between 1 and 200),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  -- Un retiro no se borra: se anula, y queda el historial.
  voided_at timestamptz,
  voided_by uuid references auth.users (id) on delete set null
);
create index cash_withdrawals_session_id_idx
  on public.cash_withdrawals (session_id, created_at desc);
create index cash_withdrawals_organization_id_idx on public.cash_withdrawals (organization_id);

-- Solo se escribe con las funciones de abajo.
alter table public.cash_withdrawals enable row level security;
grant select on public.cash_withdrawals to authenticated;

create policy "Ver los retiros" on public.cash_withdrawals
  for select to authenticated
  using (private.has_module(organization_id, 'caja'));

-- Consultas ------------------------------------------------------------------
-- Corren con los permisos de quien pregunta, así que la seguridad por fila sigue valiendo.

create function public.cash_session_withdrawn(p_session_id uuid)
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(amount), 0)
  from public.cash_withdrawals
  where session_id = p_session_id and voided_at is null;
$$;

-- Igual que antes, y el efectivo que tiene que haber descuenta los retiros.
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
    - public.cash_session_withdrawn(s.id)
  from public.cash_sessions s
  where s.id = p_session_id;
$$;

-- Operaciones ----------------------------------------------------------------
-- Errores propios: MC001 (ver la migración de Caja) y
--   MC006  no hay tanto efectivo en la caja

create function public.register_withdrawal(
  p_organization_id uuid,
  p_amount numeric,
  p_description text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  open_session_id uuid;
begin
  if not private.has_module(p_organization_id, 'caja') then
    raise exception 'Sin permiso para retirar de esta caja' using errcode = '42501';
  end if;

  -- "for update" y no "for share" como al vender: dos retiros a la vez esperan su turno.
  -- Si no, los dos verían el mismo efectivo y podrían sacar más del que hay.
  select id into open_session_id
  from public.cash_sessions
  where organization_id = p_organization_id and closed_at is null
  for update;
  if not found then
    raise exception 'La caja no está abierta' using errcode = 'MC001';
  end if;

  if p_amount > (select t.expected_amount from public.cash_session_totals(open_session_id) t) then
    raise exception 'No hay tanto efectivo en la caja' using errcode = 'MC006';
  end if;

  insert into public.cash_withdrawals (organization_id, session_id, amount, description)
  values (p_organization_id, open_session_id, p_amount, p_description);
end;
$$;

-- Solo el dueño, y solo mientras la caja siga abierta: un cierre no cambia después.
create function public.void_withdrawal(p_withdrawal_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  withdrawal public.cash_withdrawals;
begin
  select * into withdrawal from public.cash_withdrawals where id = p_withdrawal_id;
  if not found
    or not private.has_module(withdrawal.organization_id, 'caja')
    or not private.is_org_admin(withdrawal.organization_id)
  then
    raise exception 'Sin permiso para anular este retiro' using errcode = '42501';
  end if;

  perform 1 from public.cash_sessions
  where id = withdrawal.session_id and closed_at is null
  for share;
  if not found then
    raise exception 'La caja de este retiro ya se cerró' using errcode = 'MC001';
  end if;

  update public.cash_withdrawals
  set voided_at = now(), voided_by = auth.uid()
  where id = p_withdrawal_id and voided_at is null;
end;
$$;

revoke execute on function
  public.cash_session_withdrawn(uuid),
  public.register_withdrawal(uuid, numeric, text),
  public.void_withdrawal(uuid)
from public, anon;
grant execute on function
  public.cash_session_withdrawn(uuid),
  public.register_withdrawal(uuid, numeric, text),
  public.void_withdrawal(uuid)
to authenticated;
