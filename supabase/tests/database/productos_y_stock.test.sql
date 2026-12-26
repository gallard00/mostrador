-- Prueba Productos, la venta con productos y Stock. Todo corre en una transacción que se deshace.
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
select o.id, m.key from organizations o, unnest(array['caja', 'stock']) as m (key);
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');
insert into products (id, organization_id, name, unit, price) values
  ('a1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Leche', 'unidad', 1500),
  ('a2000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Queso', 'kilo', 12000),
  ('a3000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Pan', 'kilo', 2000),
  ('b1000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'Ajeno', 'unidad', 100);
insert into cash_sessions (organization_id, opening_amount) values
  ('10000000-0000-0000-0000-000000000000', 0);

create function pg_temp.login(id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.login(text) to authenticated;
create function pg_temp.sell(items text) returns uuid language sql as $$
  select public.register_sale('10000000-0000-0000-0000-000000000000',
    '[{"method": "efectivo", "amount": 100}]', p_items => items::jsonb);
$$;
grant execute on function pg_temp.sell(text) to authenticated;
create function pg_temp.stock_of(product text) returns numeric language sql as $$
  select quantity from public.stock_levels l join public.products p on p.id = l.product_id
  where p.name = product;
$$;
grant execute on function pg_temp.stock_of(text) to authenticated;

-- Sin sesión
set local role anon;
select throws_ok('select * from products', '42501', null, 'anon no lee productos');
select throws_ok('select * from stock_levels', '42501', null, 'anon no lee el stock');
select throws_ok($$select add_stock('a1000000-0000-0000-0000-000000000000', 1)$$,
  '42501', null, 'anon no carga stock');

-- Productos
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select results_eq('select name from products order by name', array['Leche', 'Pan', 'Queso'],
  'el empleado ve solo los productos de su negocio');
select lives_ok(
  $$insert into products (organization_id, name, price) values ('10000000-0000-0000-0000-000000000000', 'Yerba', 3000)$$,
  'el empleado carga un producto');
select throws_ok(
  $$insert into products (organization_id, name, price) values ('20000000-0000-0000-0000-000000000000', 'X', 1)$$,
  '42501', null, 'no carga productos en otro negocio');
select throws_ok(
  $$insert into products (organization_id, name, price) values ('10000000-0000-0000-0000-000000000000', 'X', 0)$$,
  '23514', null, 'el precio es más que cero');
select throws_ok($$update products set organization_id = '20000000-0000-0000-0000-000000000000'$$,
  '42501', null, 'no pasa un producto a otro negocio');
select throws_ok('delete from products', '42501', null, 'los productos no se borran');

-- Stock: contar y cargar
select lives_ok($$select count_stock('a1000000-0000-0000-0000-000000000000', 10)$$, 'cuenta por primera vez');
select lives_ok($$select add_stock('a1000000-0000-0000-0000-000000000000', 5)$$, 'llega mercadería');
select lives_ok($$select count_stock('a2000000-0000-0000-0000-000000000000', 2.5)$$, 'cuenta por kilo');
select is(pg_temp.stock_of('Leche'), 15.000, 'lo que llega se suma a lo que había');
select throws_ok($$select add_stock('a1000000-0000-0000-0000-000000000000', 0)$$, '23514', null, 'no se carga cero');
select throws_ok($$select count_stock('a1000000-0000-0000-0000-000000000000', -1)$$, '23514', null, 'no se cuenta en negativo');
select throws_ok($$select count_stock('b1000000-0000-0000-0000-000000000000', 1)$$, '42501', null,
  'no cuenta productos de otro negocio');
select throws_ok('update stock_levels set quantity = 99', '42501', null,
  'la cantidad no se cambia sin dejar el movimiento');
select throws_ok(
  $$insert into stock_movements (product_id, organization_id, reason, quantity)
    values ('a1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'ingreso', 1)$$,
  '42501', null, 'los movimientos no se escriben a mano');
select lives_ok(
  $$update stock_levels set min_quantity = 3 where product_id = 'a1000000-0000-0000-0000-000000000000'$$,
  'cambia el aviso de poco stock');

-- Vender con productos
select lives_ok(
  $$select pg_temp.sell('[{"product_id": "a1000000-0000-0000-0000-000000000000", "quantity": 2},
    {"product_id": "a2000000-0000-0000-0000-000000000000", "quantity": 0.25},
    {"product_id": "a3000000-0000-0000-0000-000000000000", "quantity": 1}]')$$,
  'vende tres productos, uno sin stock cargado');
select results_eq('select name, unit_price, quantity from sale_items order by name',
  $$values ('Leche', 1500.00, 2.000), ('Pan', 2000.00, 1.000), ('Queso', 12000.00, 0.250)$$,
  'la venta copia nombre y precio');
select results_eq($$select pg_temp.stock_of('Leche'), pg_temp.stock_of('Queso'), pg_temp.stock_of('Pan')$$,
  $$values (13.000, 2.250, null::numeric)$$, 'descuenta solo los que llevan stock');
select throws_ok(
  $$select pg_temp.sell('[{"product_id": "a1000000-0000-0000-0000-000000000000", "quantity": 1},
    {"product_id": "b1000000-0000-0000-0000-000000000000", "quantity": 1}]')$$,
  'MC003', null, 'no vende productos de otro negocio');
select throws_ok(
  $$select pg_temp.sell('[{"product_id": "a1000000-0000-0000-0000-000000000000", "quantity": -1}]')$$,
  '23514', null, 'no vende cantidades negativas');
select is(pg_temp.stock_of('Leche'), 13.000, 'una venta que falla no toca el stock');
select is((select count(*) from sales), 1::bigint, 'ni deja la venta a medias');
select throws_ok(
  $$insert into sale_items select * from sale_items$$, '42501', null, 'los productos vendidos no se escriben a mano');
select lives_ok($$select pg_temp.sell('[{"product_id": "a2000000-0000-0000-0000-000000000000", "quantity": 3}]')$$,
  'vende aunque la cuenta no alcance');
select is(pg_temp.stock_of('Queso'), -0.750, 'y el stock queda negativo');
select lives_ok($$select pg_temp.sell('[]')$$, 'vende solo por monto');

-- Anular
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select void_sale(sale_id) from sale_items where name = 'Leche'$$, 'la dueña anula');
select results_eq($$select pg_temp.stock_of('Leche'), pg_temp.stock_of('Queso')$$,
  $$values (15.000, -0.500)$$, 'anular devuelve lo que se había descontado');
select lives_ok($$select void_sale(sale_id) from sale_items where name = 'Leche'$$, 'anular dos veces no falla');
select is(pg_temp.stock_of('Leche'), 15.000, 'ni devuelve dos veces');
select is_empty(
  $$select 1 from stock_levels l where quantity <>
    (select sum(m.quantity) from stock_movements m where m.product_id = l.product_id)$$,
  'los movimientos suman lo que hay');

-- Producto fuera de la lista
select lives_ok($$update products set archived_at = now() where name = 'Yerba'$$, 'elimina un producto');
select throws_ok(
  $$select pg_temp.sell(json_build_array(json_build_object('product_id', id, 'quantity', 1))::text)
    from products where name = 'Yerba'$$, 'MC003', null, 'no vende un producto eliminado');

-- Otro negocio
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is_empty(
  'select product_id from stock_levels union all select product_id from stock_movements union all select product_id from sale_items',
  'otro dueño no ve nada de La Vid');
select throws_ok($$select add_stock('a1000000-0000-0000-0000-000000000000', 1)$$, '42501', null,
  'otro dueño no carga stock en La Vid');

-- Módulos apagados
reset role;
update organization_modules set enabled = false where module_key = 'stock';
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select is_empty('select 1 from stock_levels', 'con Stock apagado no se ve');
select throws_ok($$select count_stock('a1000000-0000-0000-0000-000000000000', 1)$$, '42501', null,
  'con Stock apagado no se cuenta');
select lives_ok($$select pg_temp.sell('[{"product_id": "a1000000-0000-0000-0000-000000000000", "quantity": 1}]')$$,
  'con Stock apagado igual se venden productos');
reset role;
select is(pg_temp.stock_of('Leche'), 15.000, 'y no se descuenta');
update organization_modules set enabled = false where module_key = 'productos';
set local role authenticated;
select throws_ok($$select pg_temp.sell('[{"product_id": "a1000000-0000-0000-0000-000000000000", "quantity": 1}]')$$,
  'MC003', null, 'con Productos apagado no se venden productos');

select * from finish();
rollback;
