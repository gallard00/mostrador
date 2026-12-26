-- Prueba los permisos de cada rol. Todo corre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(38);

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
  ('20000000-0000-0000-0000-000000000000', 'turnos');
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');

create function pg_temp.login(id text, app_role text default null, user_role text default null)
returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', id, 'role', 'authenticated',
    'app_metadata', json_build_object('role', app_role),
    'user_metadata', json_build_object('role', user_role))::text, true);
$$;
grant execute on function pg_temp.login(text, text, text) to authenticated;

-- Estructura
select is_empty(
  $$select relname from pg_class where relnamespace = 'public'::regnamespace
    and relkind in ('r', 'p') and not relrowsecurity$$,
  'todas las tablas de public tienen seguridad por fila');
select is_empty(
  $$select table_name from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon'$$,
  'anon no tiene permisos sobre ninguna tabla');
select is_empty(
  $$select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'private'::regnamespace
      and (has_function_privilege('anon', p.oid, 'execute')
        or not coalesce(p.proconfig @> array['search_path=""'], false))$$,
  'las funciones privadas fijan search_path y no las ejecuta anon');
select is_empty(
  $$select d from modules, unnest(depends_on) d where d not in (select key from modules)$$,
  'toda dependencia existe en el catálogo');
create table public.tabla_nueva (id int);
select ok(not has_table_privilege('authenticated', 'public.tabla_nueva', 'select'),
  'una tabla nueva nace sin permisos');
drop table public.tabla_nueva;

-- Slug
select throws_ok(
  format($$insert into organizations (name, slug, business_type) values ('X', %L, 'otro')$$, s),
  '23514', null, format('rechaza el slug "%s"', s))
from unnest(array['admin', 'La-Vid', 'almacén', '-vid', 'la--vid', '']) s;
select throws_ok(
  $$insert into organizations (name, slug, business_type) values ('X', 'la-vid', 'otro')$$,
  '23505', null, 'rechaza un slug repetido');

-- Dependencias de módulos
select results_eq(
  $$select module_key from organization_modules
    where organization_id = '20000000-0000-0000-0000-000000000000' and enabled order by 1$$,
  array['clientes', 'turnos'], 'activar turnos activa clientes');
update organization_modules set enabled = false
  where organization_id = '20000000-0000-0000-0000-000000000000' and module_key = 'clientes';
select is_empty(
  $$select 1 from organization_modules
    where organization_id = '20000000-0000-0000-0000-000000000000' and enabled$$,
  'desactivar clientes desactiva turnos');
update organization_modules set enabled = true
  where organization_id = '20000000-0000-0000-0000-000000000000' and module_key = 'turnos';
select is(
  (select enabled from organization_modules
    where organization_id = '20000000-0000-0000-0000-000000000000' and module_key = 'clientes'),
  true, 'reactivar turnos reactiva clientes');

-- Sin sesión
set local role anon;
select throws_ok('select * from organizations', '42501', null, 'anon no lee negocios');
select throws_ok('select * from memberships', '42501', null, 'anon no lee membresías');

-- Dueña de La Vid
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select results_eq('select slug from organizations', array['la-vid'], 'la dueña ve solo su negocio');
select results_eq('select module_key from organization_modules', array['caja'],
  'la dueña ve solo los módulos de su negocio');
select is((select count(*) from memberships), 2::bigint, 'la dueña ve a su equipo y a nadie más');
select is((select count(*) from modules), 7::bigint, 've el catálogo');
select ok(private.has_module('10000000-0000-0000-0000-000000000000', 'caja'), 'tiene caja');
select ok(not private.has_module('10000000-0000-0000-0000-000000000000', 'stock'), 'no tiene stock');
select ok(not private.has_module('20000000-0000-0000-0000-000000000000', 'turnos'),
  'no accede al módulo de otro negocio');
select throws_ok(
  $$insert into organizations (name, slug, business_type) values ('X', 'x', 'otro')$$,
  '42501', null, 'no crea negocios');
select throws_ok(
  $$insert into organization_modules values ('10000000-0000-0000-0000-000000000000', 'stock', true)$$,
  '42501', null, 'no se activa módulos');
select throws_ok(
  $$insert into memberships (user_id, organization_id, role) values
    ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000000', 'admin')$$,
  '42501', null, 'no se suma a otro negocio');
select throws_ok('delete from organizations', '42501', null, 'no borra negocios');
select throws_ok($$update modules set name = 'x'$$, '42501', null, 'no edita el catálogo');
select is_empty($$update organizations set status = 'activo' returning 1$$, 'no edita su negocio');

-- Empleado
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select results_eq('select user_id from memberships',
  array['00000000-0000-0000-0000-00000000000e'::uuid], 'el empleado ve solo su membresía');
select is_empty($$update memberships set role = 'admin' returning 1$$, 'no se asciende solo');

-- user_metadata lo edita el propio usuario: no da permisos
select pg_temp.login('00000000-0000-0000-0000-00000000000e', null, 'superadmin');
select ok(not private.is_superadmin(), 'user_metadata no hace superadmin a nadie');

-- Superadmin
select pg_temp.login('00000000-0000-0000-0000-000000000001', 'superadmin');
select is((select count(*) from organizations), 2::bigint, 'el superadmin ve todos los negocios');
select lives_ok(
  $$insert into organizations (name, slug, business_type) values ('Nuevo', 'nuevo', 'kiosco');
    insert into organization_modules (organization_id, module_key)
      select id, 'fiado' from organizations where slug = 'nuevo';
    insert into memberships (user_id, organization_id, role)
      select '00000000-0000-0000-0000-00000000000b', id, 'admin' from organizations where slug = 'nuevo'$$,
  'el superadmin da de alta un negocio');
select ok(not private.has_module('10000000-0000-0000-0000-000000000000', 'caja'),
  'el superadmin no entra a los datos de un negocio sin membresía');
update organizations set status = 'suspendido' where slug = 'la-vid';

-- Negocio suspendido
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select results_eq('select status::text from organizations', array['suspendido'],
  'la dueña ve que su negocio está suspendido');
select ok(not private.has_module('10000000-0000-0000-0000-000000000000', 'caja'),
  'un negocio suspendido no opera');

select * from finish();
rollback;
