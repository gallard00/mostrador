-- Módulo Reportes: no guarda nada, solo suma lo que guardan los otros módulos.
--
-- Las consultas corren con los permisos de quien pregunta, así que un reporte nunca
-- muestra más que las tablas: con Caja apagada, las ventas dan cero. Además cada una
-- pide el módulo Reportes, porque sin él un miembro no tiene que poder llamarlas.
--
-- Los períodos son dos días de Buenos Aires, y los dos cuentan.

-- Las ventas se buscan por fecha. Este índice también sirve para buscar solo por
-- negocio, así que reemplaza al anterior.
create index sales_organization_id_created_at_idx
  on public.sales (organization_id, created_at);
drop index public.sales_organization_id_idx;

-- El momento en que empieza un día en Buenos Aires.
create function private.day_start(p_day date)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select p_day::timestamp at time zone 'America/Argentina/Buenos_Aires';
$$;

create function public.report_sales_summary(p_organization_id uuid, p_from date, p_to date)
returns table (sales_count bigint, sales_total numeric, sales_average numeric)
language sql
stable
set search_path = ''
as $$
  select count(*), coalesce(sum(total), 0), coalesce(round(avg(total), 2), 0)
  from public.sales
  where private.has_module(p_organization_id, 'reportes')
    and organization_id = p_organization_id
    and voided_at is null
    and created_at >= private.day_start(p_from)
    and created_at < private.day_start(p_to + 1);
$$;

-- Una fila por día, también los días sin ventas.
create function public.report_sales_by_day(p_organization_id uuid, p_from date, p_to date)
returns table (day date, sales_count bigint, sales_total numeric)
language sql
stable
set search_path = ''
as $$
  with sold as (
    select
      (created_at at time zone 'America/Argentina/Buenos_Aires')::date as day,
      count(*) as sales_count,
      sum(total) as sales_total
    from public.sales
    where organization_id = p_organization_id
      and voided_at is null
      and created_at >= private.day_start(p_from)
      and created_at < private.day_start(p_to + 1)
    group by 1
  )
  select d.day, coalesce(sold.sales_count, 0), coalesce(sold.sales_total, 0)
  from (select p_from + n as day from generate_series(0, p_to - p_from) as n) d
  left join sold on sold.day = d.day
  where private.has_module(p_organization_id, 'reportes')
  order by d.day;
$$;

create function public.report_payments(p_organization_id uuid, p_from date, p_to date)
returns table (method public.payment_method, amount numeric)
language sql
stable
set search_path = ''
as $$
  select p.method, sum(p.amount)
  from public.sales s
  join public.payments p on p.sale_id = s.id
  where private.has_module(p_organization_id, 'reportes')
    and s.organization_id = p_organization_id
    and s.voided_at is null
    and s.created_at >= private.day_start(p_from)
    and s.created_at < private.day_start(p_to + 1)
  group by p.method
  order by sum(p.amount) desc, p.method;
$$;

-- Los que más plata dejaron. Si un producto pasó de venderse por unidad a por kilo sale
-- dos veces, porque esas cantidades no se pueden sumar.
create function public.report_top_products(
  p_organization_id uuid,
  p_from date,
  p_to date,
  p_limit integer
)
returns table (
  product_id uuid,
  name text,
  unit public.product_unit,
  quantity numeric,
  amount numeric
)
language sql
stable
set search_path = ''
as $$
  select p.id, p.name, i.unit, sum(i.quantity), sum(round(i.unit_price * i.quantity, 2))
  from public.sales s
  join public.sale_items i on i.sale_id = s.id
  join public.products p on p.id = i.product_id
  where private.has_module(p_organization_id, 'reportes')
    and s.organization_id = p_organization_id
    and s.voided_at is null
    and s.created_at >= private.day_start(p_from)
    and s.created_at < private.day_start(p_to + 1)
  group by p.id, p.name, i.unit
  order by 5 desc, p.name
  limit p_limit;
$$;

-- Un turno pendiente todavía no es un turno dado: no cuenta en ninguno de los dos.
create function public.report_appointments(p_organization_id uuid, p_from date, p_to date)
returns table (booked_count bigint, cancelled_count bigint)
language sql
stable
set search_path = ''
as $$
  select
    count(*) filter (where status in ('confirmado', 'cumplido')),
    count(*) filter (where status = 'cancelado')
  from public.appointments
  where private.has_module(p_organization_id, 'reportes')
    and organization_id = p_organization_id
    and starts_at >= private.day_start(p_from)
    and starts_at < private.day_start(p_to + 1);
$$;

create function public.report_top_services(
  p_organization_id uuid,
  p_from date,
  p_to date,
  p_limit integer
)
returns table (service_id uuid, name text, booked_count bigint)
language sql
stable
set search_path = ''
as $$
  select s.id, s.name, count(*)
  from public.appointments a
  join public.services s on s.id = a.service_id
  where private.has_module(p_organization_id, 'reportes')
    and a.organization_id = p_organization_id
    and a.status in ('confirmado', 'cumplido')
    and a.starts_at >= private.day_start(p_from)
    and a.starts_at < private.day_start(p_to + 1)
  group by s.id, s.name
  order by 3 desc, s.name
  limit p_limit;
$$;

revoke execute on function
  private.day_start(date),
  public.report_sales_summary(uuid, date, date),
  public.report_sales_by_day(uuid, date, date),
  public.report_payments(uuid, date, date),
  public.report_top_products(uuid, date, date, integer),
  public.report_appointments(uuid, date, date),
  public.report_top_services(uuid, date, date, integer)
from public, anon;
grant execute on function
  private.day_start(date),
  public.report_sales_summary(uuid, date, date),
  public.report_sales_by_day(uuid, date, date),
  public.report_payments(uuid, date, date),
  public.report_top_products(uuid, date, date, integer),
  public.report_appointments(uuid, date, date),
  public.report_top_services(uuid, date, date, integer)
to authenticated;
