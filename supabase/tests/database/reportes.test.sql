-- Prueba los reportes. Todo corre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- Datos: La Vid (dueña y empleado, con todo prendido) y Corte Fino (otro dueño).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local'),
  ('00000000-0000-0000-0000-00000000000e', 'empleado@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'otro@test.local');
insert into organizations (id, name, slug, business_type) values
  ('10000000-0000-0000-0000-000000000000', 'La Vid', 'la-vid', 'almacen'),
  ('20000000-0000-0000-0000-000000000000', 'Corte Fino', 'corte-fino', 'barberia');
insert into organization_modules (organization_id, module_key)
select o.id, m.key
from organizations o, unnest(array['caja', 'productos', 'turnos', 'reportes']) as m (key);
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');
insert into cash_sessions (id, organization_id, opening_amount) values
  ('c1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 0),
  ('c2000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 0);
insert into products (id, organization_id, name, unit, price) values
  ('a1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Leche', 'unidad', 1500),
  ('a2000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Queso', 'kilo', 12000);

-- Se cargan directo para elegir la fecha. Período de las pruebas: 1 al 3 de diciembre.
insert into sales (id, organization_id, session_id, total, created_at, voided_at) values
  -- El primer y el último minuto del período, y uno de cada lado.
  ('51000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000000', 3000, '2026-12-01 00:00-03', null),
  ('52000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000000', 7000.50, '2026-12-03 23:59-03', null),
  ('53000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000000', 1, '2026-11-30 23:59-03', null),
  ('54000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000000', 2, '2026-12-04 00:00-03', null),
  -- Anulada, y de otro negocio.
  ('55000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000000', 900, '2026-12-01 12:00-03', '2026-12-01 12:05-03'),
  ('56000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'c2000000-0000-0000-0000-000000000000', 800, '2026-12-01 12:00-03', null);
insert into payments (sale_id, organization_id, method, amount) values
  ('51000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'efectivo', 3000),
  ('52000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'efectivo', 2000.50),
  ('52000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'qr', 5000),
  ('53000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'debito', 1),
  ('55000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'efectivo', 900),
  ('56000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'credito', 800);
insert into sale_items (sale_id, product_id, organization_id, name, unit, unit_price, quantity) values
  ('51000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Leche', 'unidad', 1500, 2),
  ('52000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Leche vieja', 'unidad', 1000, 1),
  ('52000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Queso', 'kilo', 12000, 0.5),
  ('55000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Queso', 'kilo', 12000, 9);

insert into customers (id, organization_id, name) values
  ('d1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Ana');
insert into services (id, organization_id, name, duration_minutes) values
  ('e1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Corte', 30),
  ('e2000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Color', 60);
insert into appointments
  (organization_id, customer_id, service_id, service_name, starts_at, ends_at, status)
select '10000000-0000-0000-0000-000000000000', 'd1000000-0000-0000-0000-000000000000',
  service_id::uuid, 'x', starts_at, starts_at + interval '30 min', status
from (values
  ('e1000000-0000-0000-0000-000000000000', '2026-12-01 09:00-03'::timestamptz, 'cumplido'::appointment_status),
  ('e1000000-0000-0000-0000-000000000000', '2026-12-03 23:30-03', 'confirmado'),
  ('e2000000-0000-0000-0000-000000000000', '2026-12-02 09:00-03', 'confirmado'),
  ('e2000000-0000-0000-0000-000000000000', '2026-12-02 11:00-03', 'cancelado'),
  ('e2000000-0000-0000-0000-000000000000', '2026-12-02 12:00-03', 'pendiente'),
  ('e2000000-0000-0000-0000-000000000000', '2026-12-04 00:00-03', 'cumplido')
) as a (service_id, starts_at, status);

create function pg_temp.login(id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.login(text) to authenticated;
-- Cuántas filas con algo adentro devuelven todos los reportes juntos.
create function pg_temp.visible_rows() returns bigint language sql as $$
  select
    (select sales_count from public.report_sales_summary('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03'))
    + (select count(*) from public.report_sales_by_day('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03'))
    + (select count(*) from public.report_payments('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03'))
    + (select count(*) from public.report_top_products('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03', 5))
    + (select booked_count + cancelled_count from public.report_appointments('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03'))
    + (select count(*) from public.report_top_services('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03', 5));
$$;
grant execute on function pg_temp.visible_rows() to authenticated;

-- Sin sesión
set local role anon;
select throws_ok(
  $$select * from report_sales_summary('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')$$,
  '42501', null, 'anon no ve reportes');

-- Los números
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select results_eq(
  $$select * from report_sales_summary('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')$$,
  $$values (2::bigint, 10000.50, 5000.25)$$,
  'suma el período entero en hora de Buenos Aires, sin anuladas ni otros negocios');
select results_eq(
  $$select * from report_sales_summary('10000000-0000-0000-0000-000000000000', '2025-01-01', '2025-01-31')$$,
  $$values (0::bigint, 0::numeric, 0::numeric)$$, 'un período sin ventas da cero');
select results_eq(
  $$select * from report_sales_by_day('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')$$,
  $$values ('2026-12-01'::date, 1::bigint, 3000.00), ('2026-12-02', 0, 0), ('2026-12-03', 1, 7000.50)$$,
  'cada venta cae en su día, y los días sin ventas también salen');
select results_eq(
  $$select * from report_payments('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')$$,
  $$values ('efectivo'::payment_method, 5000.50), ('qr', 5000.00)$$,
  'suma cada medio de pago, del mayor al menor');
select results_eq(
  $$select name, unit, quantity, amount from report_top_products('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03', 5)$$,
  $$values ('Queso', 'kilo'::product_unit, 0.500, 6000.00), ('Leche', 'unidad', 3.000, 4000.00)$$,
  'suma los productos con el precio que tenían y el nombre de hoy');
select is(
  (select count(*) from report_top_products('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03', 1)),
  1::bigint, 'respeta el tope');
select results_eq(
  $$select * from report_appointments('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')$$,
  $$values (3::bigint, 1::bigint)$$, 'separa dados y cancelados, sin los pendientes');
select results_eq(
  $$select name, booked_count from report_top_services('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03', 5)$$,
  $$values ('Corte', 2::bigint), ('Color', 1)$$, 'cuenta los servicios');

-- Permisos
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.visible_rows(), 0::bigint, 'otro dueño no ve nada de La Vid');

reset role;
update organization_modules set enabled = false where module_key = 'caja';
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select results_eq(
  $$select sales_count from report_sales_summary('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')$$,
  $$values (0::bigint)$$, 'con Caja apagada no salen las ventas');
select is(
  (select booked_count from report_appointments('10000000-0000-0000-0000-000000000000', '2026-12-01', '2026-12-03')),
  3::bigint, 'y los turnos siguen');

reset role;
update organization_modules set enabled = module_key <> 'reportes';
set local role authenticated;
select is(pg_temp.visible_rows(), 0::bigint, 'con Reportes apagado no sale nada');

select * from finish();
rollback;
