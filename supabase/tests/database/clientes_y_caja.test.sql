-- Prueba Clientes y Caja con cada rol. Todo corre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- Datos: La Vid (dueña y empleado) y Corte Fino (otro dueño).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'super@test.local'),
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local'),
  ('00000000-0000-0000-0000-00000000000e', 'empleado@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'otro@test.local');
insert into organizations (id, name, slug, business_type) values
  ('10000000-0000-0000-0000-000000000000', 'La Vid', 'la-vid', 'almacen'),
  ('20000000-0000-0000-0000-000000000000', 'Corte Fino', 'corte-fino', 'barberia');
insert into organization_modules (organization_id, module_key) values
  ('10000000-0000-0000-0000-000000000000', 'caja'),
  ('10000000-0000-0000-0000-000000000000', 'clientes'),
  ('20000000-0000-0000-0000-000000000000', 'caja'),
  ('20000000-0000-0000-0000-000000000000', 'clientes');
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');
insert into customers (id, organization_id, name) values
  ('c1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Marta'),
  ('c2000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'Ajeno');

create function pg_temp.login(id text, app_role text default null)
returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', id, 'role', 'authenticated',
    'app_metadata', json_build_object('role', app_role))::text, true);
$$;
grant execute on function pg_temp.login(text, text) to authenticated;

-- La caja abierta de La Vid y su última venta, para no repetir la consulta.
create function pg_temp.open_session() returns uuid language sql as $$
  select id from public.cash_sessions
  where organization_id = '10000000-0000-0000-0000-000000000000' and closed_at is null;
$$;
grant execute on function pg_temp.open_session() to authenticated;
create function pg_temp.sell(payments text, customer uuid default null) returns uuid language sql as $$
  select public.register_sale('10000000-0000-0000-0000-000000000000', payments::jsonb, customer);
$$;
grant execute on function pg_temp.sell(text, uuid) to authenticated;

-- Sin sesión
set local role anon;
select throws_ok('select * from customers', '42501', null, 'anon no lee clientes');
select throws_ok('select * from sales', '42501', null, 'anon no lee ventas');
select throws_ok(
  $$select register_sale('10000000-0000-0000-0000-000000000000', '[]')$$,
  '42501', null, 'anon no vende');

-- Clientes
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select results_eq('select name from customers', array['Marta'], 'el empleado ve solo los clientes de su negocio');
select lives_ok(
  $$insert into customers (organization_id, name, phone)
    values ('10000000-0000-0000-0000-000000000000', 'José', '11 5555-5555')$$,
  'el empleado carga un cliente');
select throws_ok(
  $$insert into customers (organization_id, name) values ('20000000-0000-0000-0000-000000000000', 'X')$$,
  '42501', null, 'no carga clientes en otro negocio');
select throws_ok(
  $$update customers set organization_id = '20000000-0000-0000-0000-000000000000'$$,
  '42501', null, 'no pasa un cliente a otro negocio');
select throws_ok('delete from customers', '42501', null, 'los clientes no se borran');

-- Caja: abrir
select throws_ok(
  $$select pg_temp.sell('[{"method": "efectivo", "amount": 100}]')$$,
  'MC001', null, 'no se vende con la caja cerrada');
select throws_ok(
  $$insert into cash_sessions (organization_id, opening_amount) values ('20000000-0000-0000-0000-000000000000', 0)$$,
  '42501', null, 'no abre la caja de otro negocio');
select lives_ok(
  $$insert into cash_sessions (organization_id, opening_amount) values ('10000000-0000-0000-0000-000000000000', 1000)$$,
  'el empleado abre la caja');
select is((select opened_by from cash_sessions), '00000000-0000-0000-0000-00000000000e'::uuid,
  'queda quién la abrió');
select throws_ok(
  $$insert into cash_sessions (organization_id, opening_amount) values ('10000000-0000-0000-0000-000000000000', 0)$$,
  '23505', null, 'no hay dos cajas abiertas a la vez');

-- Caja: vender
select lives_ok(
  $$select pg_temp.sell('[{"method": "efectivo", "amount": 0.10}, {"method": "qr", "amount": 0.20}]',
    'c1000000-0000-0000-0000-000000000000')$$,
  'vende con dos medios de pago y un cliente');
select is((select total from sales), 0.30, 'el total es la suma exacta de los cobros');
select lives_ok($$select pg_temp.sell('[{"method": "efectivo", "amount": 500}]')$$, 'vende sin cliente');
select throws_ok(
  $$select pg_temp.sell('[{"method": "efectivo", "amount": 100}]', 'c2000000-0000-0000-0000-000000000000')$$,
  'MC002', null, 'no vende a un cliente de otro negocio');
select throws_ok($$select pg_temp.sell('[]')$$, '23502', null, 'no hay venta sin cobro');
select throws_ok($$select pg_temp.sell('[{"method": "efectivo", "amount": -5}]')$$, '23514', null,
  'no hay cobros negativos');
select throws_ok(
  $$select pg_temp.sell('[{"method": "efectivo", "amount": 10}, {"method": "qr", "amount": -5}]')$$,
  '23514', null, 'tampoco compensados con otro cobro');
select is((select count(*) from sales), 2::bigint, 'una venta que falla no deja nada a medias');
select throws_ok(
  $$insert into sales (organization_id, session_id, total)
    values ('10000000-0000-0000-0000-000000000000', pg_temp.open_session(), 1)$$,
  '42501', null, 'no se escriben ventas sin pasar por la función');
select throws_ok('update cash_sessions set opening_amount = 0', '42501', null,
  'no se cambia el efectivo inicial');

-- Caja: totales y anulación
select results_eq(
  'select * from cash_session_totals(pg_temp.open_session())',
  $$values (2::bigint, 500.30, 1500.10)$$,
  'los totales separan lo vendido del efectivo que tiene que haber');
select throws_ok('select void_sale(id) from sales where total = 500', '42501', null,
  'el empleado no anula ventas');
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select lives_ok('select void_sale(id) from sales where total = 500', 'la dueña anula una venta');
select results_eq(
  'select * from cash_session_payments(pg_temp.open_session())',
  $$values ('efectivo'::payment_method, 0.10), ('qr', 0.20)$$,
  'una venta anulada deja de sumar');

-- Otro negocio
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is_empty('select 1 from sales union all select 1 from payments union all select 1 from cash_sessions',
  'otro dueño no ve la caja de La Vid');
select throws_ok(
  $$select register_sale('10000000-0000-0000-0000-000000000000', '[{"method": "efectivo", "amount": 1}]')$$,
  '42501', null, 'otro dueño no vende en La Vid');

-- El superadmin tampoco, si no es miembro
select pg_temp.login('00000000-0000-0000-0000-000000000001', 'superadmin');
select is_empty('select 1 from sales union all select 1 from customers', 'el superadmin no ve ventas ni clientes');

-- Caja: cerrar. Los ids se guardan porque otro dueño no los puede consultar.
reset role;
create temp table ids as
  select pg_temp.open_session() as session_id, (select id from sales where voided_at is null) as sale_id;
grant select on ids to authenticated;
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select throws_ok('select close_cash_session(session_id, 0) from ids', '42501', null,
  'otro dueño no cierra la caja de La Vid');
select throws_ok('select void_sale(sale_id) from ids', '42501', null, 'otro dueño no anula ventas de La Vid');
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select lives_ok('select close_cash_session(session_id, 990) from ids', 'el empleado cierra la caja');
select results_eq(
  'select expected_amount, counted_amount, difference from cash_sessions',
  $$values (1000.10, 990.00, -10.10)$$, 'el cierre guarda lo esperado, lo contado y la diferencia');
select throws_ok('select close_cash_session(session_id, 0) from ids', 'MC001', null, 'no se cierra dos veces');
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select throws_ok('select void_sale(sale_id) from ids', 'MC001', null,
  'no se anula una venta de una caja cerrada');

-- Módulo apagado
reset role;
update organization_modules set enabled = false
  where organization_id = '10000000-0000-0000-0000-000000000000';
set local role authenticated;
select is_empty('select 1 from sales union all select 1 from customers union all select 1 from cash_sessions',
  'con los módulos apagados no se ve nada');
select throws_ok(
  $$insert into cash_sessions (organization_id, opening_amount) values ('10000000-0000-0000-0000-000000000000', 0)$$,
  '42501', null, 'con Caja apagada no se abre');

select * from finish();
rollback;
