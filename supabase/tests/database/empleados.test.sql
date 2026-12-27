begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- Datos: La Vid (dueña y empleado) y Corte Fino (otro dueño). La cuenta "nuevo" todavía
-- no pertenece a ningún negocio.
insert into auth.users (id, email, raw_app_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'super@test.local', '{"role": "superadmin"}'),
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local', '{}'),
  ('00000000-0000-0000-0000-00000000000e', 'empleado@test.local', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'nuevo@test.local', '{}'),
  ('00000000-0000-0000-0000-00000000000b', 'otro@test.local', '{}');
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

create function pg_temp.login(id text)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.login(text) to authenticated;

set local role anon;
select throws_ok(
  $$select add_employee('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000f')$$,
  '42501', null, 'sin sesión no se suman empleados');

set local role authenticated;

-- Empleado
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select throws_ok(
  $$select add_employee('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000f')$$,
  '42501', null, 'el empleado no suma a otros');
select throws_ok(
  $$select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e', true)$$,
  '42501', null, 'el empleado no toca accesos');
select ok(not can_reset_employee_password('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e'),
  'el empleado no genera contraseñas');

-- Dueño de otro negocio
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$select add_employee('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000f')$$,
  '42501', null, 'el dueño de otro negocio no suma empleados');
select throws_ok(
  $$select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e', false)$$,
  '42501', null, 'el dueño de otro negocio no corta accesos');
select throws_ok(
  $$select set_employee_access('20000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e', false)$$,
  '42501', null, 'ni pasando su propio negocio');
select ok(not can_reset_employee_password('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e'),
  'el dueño de otro negocio no genera contraseñas');
select ok(not can_reset_employee_password('20000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e'),
  'ni pasando su propio negocio');

-- Dueña
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$select add_employee('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000f')$$,
  'la dueña suma un empleado');
select results_eq(
  $$select role::text, active from memberships where user_id = '00000000-0000-0000-0000-00000000000f'$$,
  $$values ('empleado', true)$$, 'queda como empleado, nunca como dueño');
select throws_ok(
  $$select add_employee('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b')$$,
  '42501', null, 'no suma una cuenta que ya es de otro negocio');
select throws_ok(
  $$select add_employee('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'no suma al superadmin');
select ok(can_reset_employee_password('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e'),
  'le genera otra contraseña a su empleado');
select ok(not can_reset_employee_password('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a'),
  'no por esta vía a un dueño');
select throws_ok(
  $$select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', false)$$,
  '42501', null, 'no se deja afuera a sí misma');
select is_empty($$update memberships set role = 'admin' returning 1$$, 'no asciende a nadie por la tabla');

-- Sin acceso
select lives_ok(
  $$select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e', false)$$,
  'la dueña le corta el acceso');
select ok(not can_reset_employee_password('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e'),
  'a quien no tiene acceso no se le genera contraseña');
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select is_empty('select 1 from organizations', 'sin acceso no ve el negocio');
select ok(not private.has_module('10000000-0000-0000-0000-000000000000', 'caja'), 'ni usa sus módulos');
select throws_ok(
  $$select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e', true)$$,
  '42501', null, 'no se lo devuelve solo');

select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e', true);
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select ok(private.has_module('10000000-0000-0000-0000-000000000000', 'caja'), 'con el acceso de vuelta, opera');

-- Una cuenta que además es de otro negocio
reset role;
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000e', '20000000-0000-0000-0000-000000000000', 'empleado');
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select ok(not can_reset_employee_password('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000e'),
  'no genera la contraseña de una cuenta que abre otro negocio');

-- Negocio suspendido
reset role;
update organizations set status = 'suspendido' where slug = 'la-vid';
set local role authenticated;
select throws_ok(
  $$select set_employee_access('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000f', false)$$,
  '42501', null, 'un negocio suspendido no administra empleados');

select * from finish();
rollback;
