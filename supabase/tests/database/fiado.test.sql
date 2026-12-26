-- Prueba Fiado y su relación con Caja. Todo corre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- Datos: La Vid (dueña y empleado) y Corte Fino (otro dueño), que usa Fiado sin Caja.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local'),
  ('00000000-0000-0000-0000-00000000000e', 'empleado@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'otro@test.local');
insert into organizations (id, name, slug, business_type) values
  ('10000000-0000-0000-0000-000000000000', 'La Vid', 'la-vid', 'almacen'),
  ('20000000-0000-0000-0000-000000000000', 'Corte Fino', 'corte-fino', 'barberia');
insert into organization_modules (organization_id, module_key) values
  ('10000000-0000-0000-0000-000000000000', 'caja'),
  ('10000000-0000-0000-0000-000000000000', 'fiado'),
  ('20000000-0000-0000-0000-000000000000', 'fiado');
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');
insert into customers (id, organization_id, name) values
  ('c1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Marta'),
  ('c3000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'José'),
  ('c2000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'Ajeno');
insert into cash_sessions (organization_id, opening_amount) values
  ('10000000-0000-0000-0000-000000000000', 1000);

create function pg_temp.login(id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.login(text) to authenticated;
create function pg_temp.sell(payments text, customer uuid default null) returns uuid language sql as $$
  select public.register_sale('10000000-0000-0000-0000-000000000000', payments::jsonb, customer);
$$;
grant execute on function pg_temp.sell(text, uuid) to authenticated;
create function pg_temp.marta() returns numeric language sql as $$
  select public.customer_balance('c1000000-0000-0000-0000-000000000000');
$$;
grant execute on function pg_temp.marta() to authenticated;
create function pg_temp.session() returns uuid language sql as $$
  select id from public.cash_sessions
  where organization_id = '10000000-0000-0000-0000-000000000000';
$$;
grant execute on function pg_temp.session() to authenticated;

-- Sin sesión
set local role anon;
select throws_ok('select * from credit_movements', '42501', null, 'anon no lee la libreta');
select throws_ok($$select add_credit('c1000000-0000-0000-0000-000000000000', 1)$$,
  '42501', null, 'anon no anota');
select throws_ok($$select credit_total('10000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'anon no ve cuánto deben');

-- Vender fiado
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select lives_ok(
  $$select pg_temp.sell('[{"method": "efectivo", "amount": 200}, {"method": "fiado", "amount": 0.30}]',
    'c1000000-0000-0000-0000-000000000000')$$,
  'el empleado cobra una parte y fía el resto');
select is(pg_temp.marta(), 0.30, 'la deuda es solo la parte fiada');
select throws_ok(
  $$select pg_temp.sell('[{"method": "fiado", "amount": 100}]')$$,
  'MC004', null, 'no se fía sin decir a quién');
select is((select count(*) from sales), 1::bigint, 'esa venta no deja nada a medias');
select results_eq(
  'select * from cash_session_totals(pg_temp.session())',
  $$values (1::bigint, 200.30, 1200.00)$$,
  'lo fiado cuenta como vendido, pero no como efectivo');

-- Anotar
select lives_ok(
  $$select add_credit('c1000000-0000-0000-0000-000000000000', 1000, 'Lo que debía de antes')$$,
  'el empleado anota una deuda');
select is(pg_temp.marta(), 1000.30, 'se suma a lo que debía');
select throws_ok($$select add_credit('c1000000-0000-0000-0000-000000000000', -5)$$,
  '23514', null, 'no se anota en negativo');
select throws_ok($$select add_credit('c1000000-0000-0000-0000-000000000000', null)$$,
  '23502', null, 'ni sin monto');
select throws_ok($$select add_credit('c2000000-0000-0000-0000-000000000000', 5)$$,
  '42501', null, 'no se le anota a un cliente de otro negocio');
select throws_ok(
  $$insert into credit_movements (organization_id, customer_id, reason, amount)
    values ('10000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-000000000000', 'anotado', 1)$$,
  '42501', null, 'la libreta no se escribe sin pasar por las funciones');
select throws_ok('update credit_movements set amount = 1', '42501', null, 'ni se cambia');
select throws_ok('delete from credit_movements', '42501', null, 'ni se borra');

-- Pagar
select throws_ok(
  $$select register_credit_payment('c1000000-0000-0000-0000-000000000000', 1000.31, 'efectivo')$$,
  'MC005', null, 'no paga más de lo que debe');
select throws_ok(
  $$select register_credit_payment('c1000000-0000-0000-0000-000000000000', 100, 'fiado')$$,
  '23514', null, 'no paga fiando');
select throws_ok(
  $$select register_credit_payment('c1000000-0000-0000-0000-000000000000', -100, 'efectivo')$$,
  '23514', null, 'no hay pagos negativos');
select throws_ok(
  $$select register_credit_payment('c2000000-0000-0000-0000-000000000000', 1, 'efectivo')$$,
  '42501', null, 'no le cobra a un cliente de otro negocio');
select lives_ok(
  $$select register_credit_payment('c1000000-0000-0000-0000-000000000000', 400.10, 'efectivo')$$,
  'paga una parte en efectivo');
select lives_ok(
  $$select register_credit_payment('c1000000-0000-0000-0000-000000000000', 100, 'qr')$$,
  'y otra con QR');
select is(pg_temp.marta(), 500.20, 'la deuda baja');
select results_eq(
  'select * from cash_session_totals(pg_temp.session())',
  $$values (1::bigint, 200.30, 1600.10)$$,
  'el efectivo entra en la caja y no suma como venta');
select results_eq(
  'select * from cash_session_credit_payments(pg_temp.session())',
  $$values ('efectivo'::payment_method, 400.10), ('qr', 100.00)$$,
  'la caja muestra los pagos por medio');

-- Totales
select add_credit('c3000000-0000-0000-0000-000000000000', 50);
select is(credit_total('10000000-0000-0000-0000-000000000000'), 550.20, 'suma lo que deben todos');
update customers set archived_at = now() where name = 'José';
select is(credit_total('10000000-0000-0000-0000-000000000000'), 550.20,
  'sacar a un cliente de la lista no borra su deuda');
select throws_ok($$select add_credit('c3000000-0000-0000-0000-000000000000', 50)$$,
  'MC002', null, 'pero no se le fía más');
select lives_ok(
  $$select register_credit_payment('c3000000-0000-0000-0000-000000000000', 50, 'transferencia')$$,
  'y puede pagar');

-- Anular
select throws_ok($$select void_credit_movement(id) from credit_movements where amount = 1000$$,
  '42501', null, 'el empleado no anula');
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select void_credit_movement(id) from credit_movements where reason = 'venta'$$,
  '42501', null, 'lo fiado en una venta no se anula suelto');
select lives_ok($$select void_credit_movement(id) from credit_movements where amount = -400.10$$,
  'la dueña anula un pago');
select is(pg_temp.marta(), 900.30, 'la deuda vuelve');
select is((select expected_amount from cash_session_totals(pg_temp.session())), 1200.00,
  'y el efectivo sale de la caja');
select lives_ok($$select void_credit_movement(id) from credit_movements where amount = 1000$$,
  'la dueña anula algo anotado');
select void_sale(id) from sales;
select is(pg_temp.marta(), -100.00, 'al anular la venta, lo que ya pagó queda a favor');
select is(credit_total('10000000-0000-0000-0000-000000000000'), 0.00,
  'un saldo a favor no resta de lo que deben los demás');

-- Otro negocio, sin Caja
reset role;
create temp table ids as select id from credit_movements where amount = -100;
grant select on ids to authenticated;
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is_empty('select 1 from credit_movements', 'otro dueño no ve la libreta de La Vid');
select is_empty($$select * from customer_balances('10000000-0000-0000-0000-000000000000')$$,
  'ni lo que deben sus clientes');
select throws_ok('select void_credit_movement(id) from ids', '42501', null, 'ni anula sus movimientos');
select add_credit('c2000000-0000-0000-0000-000000000000', 80);
select lives_ok(
  $$select register_credit_payment('c2000000-0000-0000-0000-000000000000', 30, 'efectivo')$$,
  'sin el módulo Caja, un pago no necesita una caja abierta');
select is(customer_balance('c2000000-0000-0000-0000-000000000000'), 50.00, 'y baja la deuda igual');

-- Caja cerrada
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select add_credit('c1000000-0000-0000-0000-000000000000', 500);
select register_credit_payment('c1000000-0000-0000-0000-000000000000', 10, 'efectivo');
select close_cash_session(pg_temp.session(), 1010);
select results_eq('select expected_amount, difference from cash_sessions',
  $$values (1010.00, 0.00)$$, 'el cierre cuenta los pagos de deudas');
select throws_ok(
  $$select register_credit_payment('c1000000-0000-0000-0000-000000000000', 10, 'efectivo')$$,
  'MC001', null, 'con la caja cerrada no se cobra');
select throws_ok('select void_credit_movement(id) from credit_movements where amount = -10',
  'MC001', null, 'ni se anula un pago de una caja cerrada');
select lives_ok($$select add_credit('c1000000-0000-0000-0000-000000000000', 5)$$,
  'pero sí se puede anotar');

-- Módulo apagado
reset role;
insert into cash_sessions (organization_id, opening_amount) values
  ('10000000-0000-0000-0000-000000000000', 0);
update organization_modules set enabled = false
  where organization_id = '10000000-0000-0000-0000-000000000000' and module_key = 'fiado';
set local role authenticated;
select is((select count(*) from credit_movements where reason <> 'pago'), 0::bigint,
  'con Fiado apagado no se ve la libreta');
select is((select count(*) from credit_movements where session_id is not null and voided_at is null), 3::bigint,
  'pero la caja conserva los pagos que recibió');
select throws_ok(
  $$select pg_temp.sell('[{"method": "fiado", "amount": 100}]', 'c1000000-0000-0000-0000-000000000000')$$,
  '42501', null, 'ni se vende fiado');

select * from finish();
rollback;
