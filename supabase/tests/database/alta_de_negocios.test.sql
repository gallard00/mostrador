begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'super@test.local'),
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local');

create function pg_temp.login(id text, app_role text default null)
returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', id, 'role', 'authenticated',
    'app_metadata', json_build_object('role', app_role))::text, true);
$$;
grant execute on function pg_temp.login(text, text) to authenticated;

create function pg_temp.enabled_modules(org_slug text)
returns text[] language sql as $$
  select coalesce(array_agg(om.module_key order by om.module_key), '{}')
  from public.organization_modules om
  join public.organizations o on o.id = om.organization_id
  where o.slug = org_slug and om.enabled;
$$;
grant execute on function pg_temp.enabled_modules(text) to authenticated;

set local role anon;
select throws_ok(
  $$select create_organization('X', 'x', 'otro', '{caja}', '00000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'sin sesión no se da de alta');

set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$select create_organization('X', 'x', 'otro', '{caja}', '00000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'un usuario común no da de alta negocios');

select pg_temp.login('00000000-0000-0000-0000-000000000001', 'superadmin');
select lives_ok(
  $$select create_organization('La Vid', 'la-vid', 'almacen', '{caja,stock}',
    '00000000-0000-0000-0000-00000000000a')$$,
  'el superadmin da de alta un negocio');
select is(pg_temp.enabled_modules('la-vid'), '{caja,productos,stock}'::text[],
  'quedan prendidos los módulos pedidos y sus dependencias');
select results_eq(
  $$select m.user_id, m.role::text from memberships m
    join organizations o on o.id = m.organization_id where o.slug = 'la-vid'$$,
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid, 'admin')$$,
  'el dueño queda como admin');

select throws_ok(
  $$select create_organization('Otro', 'la-vid', 'otro', '{caja}',
    '00000000-0000-0000-0000-00000000000a')$$,
  '23505', null, 'rechaza un link repetido');
select throws_ok(
  $$select create_organization('Sin dueño', 'sin-duenio', 'otro', '{caja}',
    '00000000-0000-0000-0000-0000000000ff')$$,
  '23503', null, 'rechaza un dueño que no existe');
select is_empty($$select 1 from organizations where slug = 'sin-duenio'$$,
  'si falla la membresía no queda el negocio a medio crear');
select throws_ok(
  $$select create_organization('Sin módulo', 'sin-modulo', 'otro', '{inventado}',
    '00000000-0000-0000-0000-00000000000a')$$,
  '23503', null, 'rechaza un módulo que no existe');

select set_organization_modules(id, '{fiado}') from organizations where slug = 'la-vid';
select is(pg_temp.enabled_modules('la-vid'), '{clientes,fiado}'::text[],
  'cambiar los módulos apaga los que no se pidieron');
select set_organization_modules(id, '{turnos}') from organizations where slug = 'la-vid';
select is(pg_temp.enabled_modules('la-vid'), '{clientes,turnos}'::text[],
  'un módulo pedido queda prendido aunque se apague y se prenda su dependencia');
select set_organization_modules(id, '{}') from organizations where slug = 'la-vid';
select is(pg_temp.enabled_modules('la-vid'), '{}'::text[], 'se pueden apagar todos');

select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$select set_organization_modules(id, '{caja}') from organizations where slug = 'la-vid'$$,
  '42501', null, 'la dueña no se activa módulos');

select * from finish();
rollback;
