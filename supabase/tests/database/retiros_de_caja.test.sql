-- Prueba los retiros de Caja con cada rol. Todo corre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- Datos: La Vid (dueña y empleado), con la caja abierta, y Corte Fino (otro dueño).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local'),
  ('00000000-0000-0000-0000-00000000000e', 'empleado@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'otro@test.local');
insert into organizations (id, name, slug, business_type) values
  ('10000000-0000-0000-0000-000000000000', 'La Vid', 'la-vid', 'almacen'),
  ('20000000-0000-0000-0000-000000000000', 'Corte Fino', 'corte-fino', 'barberia');
insert into organization_modules (organization_id, module_key) values
  ('10000000-0000-0000-0000-000000000000', 'caja'),
  ('20000000-0000-0000-0000-000000000000', 'caja');
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');
insert into cash_sessions (id, organization_id, opening_amount) values
  ('50000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 1000);

create function pg_temp.login(id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.login(text) to authenticated;
create function pg_temp.withdraw(amount numeric, reason text default 'Proveedor')
returns void language sql as $$
  select public.register_withdrawal('10000000-0000-0000-0000-000000000000', amount, reason);
$$;
grant execute on function pg_temp.withdraw(numeric, text) to authenticated;
create function pg_temp.expected() returns numeric language sql as $$
  select expected_amount
  from public.cash_session_totals('50000000-0000-0000-0000-000000000000');
$$;
grant execute on function pg_temp.expected() to authenticated;

-- Sin sesión
set local role anon;
select throws_ok('select * from cash_withdrawals', '42501', null, 'anon no lee los retiros');
select throws_ok(
  $$select register_withdrawal('10000000-0000-0000-0000-000000000000', 1, 'X')$$,
  '42501', null, 'anon no retira');

-- Retirar
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select lives_ok(
  $$select register_sale('10000000-0000-0000-0000-000000000000',
    '[{"method": "efectivo", "amount": 500}, {"method": "qr", "amount": 300}]')$$,
  'hay una venta en efectivo y QR');
select lives_ok($$select pg_temp.withdraw(1200.10)$$, 'el empleado retira para un proveedor');
select is(pg_temp.expected(), 299.90, 'el efectivo que tiene que haber baja');
select results_eq(
  $$select sales_count, sales_total from cash_session_totals('50000000-0000-0000-0000-000000000000')$$,
  $$values (1::bigint, 800.00)$$, 'lo vendido no cambia');
select is((select created_by from cash_withdrawals), '00000000-0000-0000-0000-00000000000e'::uuid,
  'queda quién lo retiró');
select throws_ok($$select pg_temp.withdraw(299.91)$$, 'MC006', null,
  'no se retira más efectivo del que hay: lo cobrado con QR no cuenta');
select lives_ok($$select pg_temp.withdraw(299.90)$$, 'se puede retirar todo');
select is(pg_temp.expected(), 0.00, 'y la caja queda en cero');
select throws_ok($$select pg_temp.withdraw(0)$$, '23514', null, 'no se retira cero');
select throws_ok($$select pg_temp.withdraw(-5)$$, '23514', null, 'no se retira en negativo');
select throws_ok($$select pg_temp.withdraw(null)$$, '23502', null, 'no se retira sin monto');
select throws_ok(
  $$insert into cash_withdrawals (organization_id, session_id, amount, description)
    values ('10000000-0000-0000-0000-000000000000', '50000000-0000-0000-0000-000000000000', 1, 'X')$$,
  '42501', null, 'no se escriben retiros sin pasar por la función');

-- Anular
select throws_ok('select void_withdrawal(id) from cash_withdrawals where amount = 299.90',
  '42501', null, 'el empleado no anula retiros');
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select pg_temp.withdraw(0.01, '')$$, 'MC006', null, 'sin efectivo no se retira');
select lives_ok('select void_withdrawal(id) from cash_withdrawals where amount = 299.90',
  'la dueña anula un retiro');
select is(pg_temp.expected(), 299.90, 'un retiro anulado vuelve a la caja');
select throws_ok($$select pg_temp.withdraw(1, '')$$, '23514', null, 'hay que decir para qué');

-- Otro negocio. El id se guarda porque otro dueño no lo puede consultar.
reset role;
create temp table ids as select id from cash_withdrawals where voided_at is null;
grant select on ids to authenticated;
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is_empty('select 1 from cash_withdrawals', 'otro dueño no ve los retiros de La Vid');
select throws_ok($$select pg_temp.withdraw(1)$$, '42501', null, 'otro dueño no retira de La Vid');
select throws_ok('select void_withdrawal(id) from ids', '42501', null,
  'otro dueño no anula retiros de La Vid');
select throws_ok(
  $$select register_withdrawal('20000000-0000-0000-0000-000000000000', 1, 'X')$$,
  'MC001', null, 'no se retira con la caja cerrada');

-- Cerrar
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select close_cash_session('50000000-0000-0000-0000-000000000000', 299.90)$$,
  'la dueña cierra la caja');
select results_eq('select expected_amount, difference from cash_sessions',
  $$values (299.90, 0.00)$$, 'con el retiro anotado, el cierre da justo');
select throws_ok('select void_withdrawal(id) from ids', 'MC001', null,
  'no se anula un retiro de una caja cerrada');

-- Módulo apagado
reset role;
update organization_modules set enabled = false
  where organization_id = '10000000-0000-0000-0000-000000000000';
set local role authenticated;
select is_empty('select 1 from cash_withdrawals', 'con Caja apagada no se ven los retiros');

select * from finish();
rollback;
