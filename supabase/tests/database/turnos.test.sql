-- Prueba Turnos y las reservas online. Todo corre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- Datos: Corte Fino (dueña y empleado, atienden de a uno) y La Vid (otro dueño).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'duena@test.local'),
  ('00000000-0000-0000-0000-00000000000e', 'empleado@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'otro@test.local');
insert into organizations (id, name, slug, business_type) values
  ('10000000-0000-0000-0000-000000000000', 'Corte Fino', 'corte-fino', 'barberia'),
  ('20000000-0000-0000-0000-000000000000', 'La Vid', 'la-vid', 'almacen');
insert into organization_modules (organization_id, module_key)
select id, 'turnos' from organizations;
insert into memberships (user_id, organization_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000000', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000000', 'empleado'),
  ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000000', 'admin');
insert into services (id, organization_id, name, duration_minutes, price) values
  ('a1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Corte', 30, 9000),
  ('a2000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Color', 60, null),
  ('b1000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'Ajeno', 30, null);
insert into customers (id, organization_id, name, phone) values
  ('c1000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'Marta', '+54 9 11 5555-5555'),
  ('d1000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'Ajena', '11 5555-5555');

create function pg_temp.login(id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
-- Una hora de Buenos Aires dentro de tantos días.
create function pg_temp.at_time(days integer, hour time) returns timestamptz language sql as $$
  select ((now() at time zone 'America/Argentina/Buenos_Aires')::date + days + hour)
    at time zone 'America/Argentina/Buenos_Aires';
$$;
create function pg_temp.book(service text, starts timestamptz, customer uuid default 'c1000000-0000-0000-0000-000000000000')
returns uuid language sql as $$
  select public.book_appointment('10000000-0000-0000-0000-000000000000',
    (service || '000000-0000-0000-0000-000000000000')::uuid, starts, customer);
$$;
create function pg_temp.request(starts timestamptz, phone text, name text default 'Lucas')
returns void language sql as $$
  select public.request_appointment('corte-fino', 'a1000000-0000-0000-0000-000000000000', starts, name, phone);
$$;
create function pg_temp.slots(service text, days integer) returns bigint language sql as $$
  select count(*) from public.booking_slots('corte-fino', (service || '000000-0000-0000-0000-000000000000')::uuid)
  where starts_at >= pg_temp.at_time(days, '00:00') and starts_at < pg_temp.at_time(days + 1, '00:00');
$$;
grant execute on function pg_temp.login(text), pg_temp.at_time(integer, time),
  pg_temp.book(text, timestamptz, uuid), pg_temp.request(timestamptz, text, text),
  pg_temp.slots(text, integer) to authenticated, anon, service_role;

-- Sin sesión, y con sesión, nadie llega directo a lo público
set local role anon;
select throws_ok('select * from appointments', '42501', null, 'anon no lee la agenda');
select throws_ok('select * from services', '42501', null, 'anon no lee servicios');
select throws_ok($$select * from booking_page('corte-fino')$$, '42501', null, 'anon no llama a booking_page');
select throws_ok($$select pg_temp.slots('a1', 2)$$, '42501', null, 'anon no llama a booking_slots');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '09:00'), '1144444444')$$, '42501', null,
  'anon no reserva sin pasar por la app');
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '09:00'), '1144444444')$$, '42501', null,
  'con sesión tampoco');

-- Configuración
select throws_ok($$select save_booking_settings('10000000-0000-0000-0000-000000000000', 1, true, '[]')$$,
  '42501', null, 'el empleado no cambia los horarios');
select throws_ok('insert into opening_hours values (''10000000-0000-0000-0000-000000000000'', 1, ''09:00'', ''10:00'')',
  '42501', null, 'los horarios no se escriben a mano');
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select save_booking_settings('10000000-0000-0000-0000-000000000000', 1, true, '[]')$$,
  '42501', null, 'otro dueño no cambia los horarios de Corte Fino');
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select save_booking_settings('10000000-0000-0000-0000-000000000000', 1, true,
  (select jsonb_agg(jsonb_build_object('weekday', d, 'opens_at', '09:00', 'closes_at', '12:00',
    'reopens_at', '16:00', 'recloses_at', '18:00')) from generate_series(1, 7) d))$$,
  'la dueña carga los horarios');
select throws_ok($$select save_booking_settings('10000000-0000-0000-0000-000000000000', 1, true,
  '[{"weekday": 1, "opens_at": "09:00", "closes_at": "13:00", "reopens_at": "12:00", "recloses_at": "18:00"}]')$$,
  '23514', null, 'los tramos no se pisan');
select is((select count(*) from opening_hours), 7::bigint, 'un horario mal cargado no borra los anteriores');

-- Turnos del negocio
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select results_eq('select name from services order by name', array['Color', 'Corte'], 've solo sus servicios');
select throws_ok(
  $$insert into services (organization_id, name, duration_minutes) values ('20000000-0000-0000-0000-000000000000', 'X', 30)$$,
  '42501', null, 'no carga servicios en otro negocio');
select lives_ok($$select pg_temp.book('a1', pg_temp.at_time(2, '09:00'))$$, 'da un turno');
select results_eq('select service_name, price, ends_at - starts_at, status::text from appointments',
  $$values ('Corte', 9000.00, interval '30 minutes', 'confirmado')$$, 'copia el servicio y nace confirmado');
select throws_ok($$select pg_temp.book('a2', pg_temp.at_time(2, '08:30'))$$, 'MT001', null, 'no pisa otro turno');
select lives_ok($$select pg_temp.book('a1', pg_temp.at_time(2, '09:30'))$$, 'uno pegado al otro entra');
select lives_ok($$select pg_temp.book('a1', pg_temp.at_time(2, '21:00'))$$, 'el negocio puede dar un turno fuera de hora');
select throws_ok($$select pg_temp.book('b1', pg_temp.at_time(3, '09:00'))$$, 'MT004', null, 'no usa servicios ajenos');
select throws_ok($$select pg_temp.book('a1', pg_temp.at_time(3, '09:00'), 'd1000000-0000-0000-0000-000000000000')$$,
  'MT005', null, 'no usa clientes ajenos');
select lives_ok($$select book_appointment('10000000-0000-0000-0000-000000000000',
  'a1000000-0000-0000-0000-000000000000', pg_temp.at_time(3, '09:00'), p_customer_name => 'Pedro')$$,
  'da un turno a un cliente nuevo sin teléfono');
select is((select count(*) from customers where name = 'Pedro'), 1::bigint, 'y lo suma a Clientes');
select throws_ok($$select book_appointment('10000000-0000-0000-0000-000000000000',
  'a1000000-0000-0000-0000-000000000000', pg_temp.at_time(3, '09:00'), p_customer_name => 'Fantasma')$$,
  'MT001', null, 'si no hay lugar, falla');
select is_empty($$select 1 from customers where name = 'Fantasma'$$, 'y no deja un cliente suelto');
select throws_ok($$update appointments set status = 'cancelado'$$, '42501', null, 'el estado no se cambia a mano');

-- Dos personas atendiendo
reset role;
update booking_settings set capacity = 2;
set local role authenticated;
select lives_ok($$select pg_temp.book('a2', pg_temp.at_time(2, '09:00'))$$,
  'con dos personas, entra uno largo al lado de dos cortos seguidos');
select throws_ok($$select pg_temp.book('a1', pg_temp.at_time(2, '09:30'))$$, 'MT001', null, 'pero no un tercero');
reset role;
update booking_settings set capacity = 1;
delete from appointments;

-- Reservas online
set local role service_role;
select results_eq($$select * from booking_page('corte-fino')$$, $$values ('Corte Fino', true)$$, 'la página está abierta');
select is_empty($$select * from booking_page('no-existe')$$, 'un link que no existe no da nada');
select results_eq($$select name from booking_services('corte-fino')$$, array['Color', 'Corte'], 'muestra los servicios');
select is_empty($$select * from booking_slots('corte-fino', 'b1000000-0000-0000-0000-000000000000')$$,
  'no ofrece servicios de otro negocio');
select is(pg_temp.slots('a1', 2), 10::bigint, '30 minutos: 6 a la mañana y 4 a la tarde');
select is(pg_temp.slots('a2', 2), 8::bigint, '60 minutos: el último termina a la hora de cierre');
select is(pg_temp.slots('a1', 31), 0::bigint, 'no más allá de 30 días');
select is_empty($$select 1 from booking_slots('corte-fino', 'a1000000-0000-0000-0000-000000000000')
  where starts_at <= now() + interval '1 hour'$$, 'ni con menos de una hora');
select lives_ok($$select pg_temp.request(pg_temp.at_time(2, '09:00'), '1155555555')$$, 'reserva');
select is(pg_temp.slots('a1', 2), 9::bigint, 'el lugar deja de ofrecerse');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '09:00'), '1144444444')$$, 'MT001', null,
  'el mismo horario no se da dos veces');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '13:00'), '1144444444')$$, 'MT001', null,
  'no reserva fuera del horario');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '09:40'), '1144444444')$$, 'MT001', null,
  'ni en una hora que no se ofrece');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '10:00'), '4444')$$, '23514', null, 'pide un teléfono completo');
select lives_ok($$select pg_temp.request(pg_temp.at_time(2, '10:00'), '1155555555')$$, 'segundo turno');
select lives_ok($$select pg_temp.request(pg_temp.at_time(2, '11:00'), '1155555555')$$, 'tercero');
select throws_ok($$select pg_temp.request(pg_temp.at_time(2, '11:30'), '1155555555')$$, 'MT003', null,
  'una persona no llena la agenda');
select lives_ok($$select pg_temp.request(pg_temp.at_time(4, '11:30'), '1144444444', 'Nadia')$$, 'reserva alguien nuevo');

reset role;
select results_eq(
  $$select c.name, a.booked_online_as, a.status::text from appointments a join customers c on c.id = a.customer_id
    order by a.starts_at limit 1$$,
  $$values ('Marta', 'Lucas', 'pendiente')$$,
  'reconoce al cliente por el teléfono y guarda el nombre que escribió');
select is((select phone from customers where name = 'Nadia'), '1144444444', 'el cliente nuevo queda en Clientes');

-- Estados
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is_empty('select 1 from appointments', 'otro dueño no ve la agenda');
reset role;
create temp table one as select id from appointments order by starts_at limit 1;
grant select on one to authenticated;
set local role authenticated;
select throws_ok($$select change_appointment_status(id, 'confirmado') from one$$, '42501', null,
  'otro dueño no confirma');
select pg_temp.login('00000000-0000-0000-0000-00000000000e');
select throws_ok($$select change_appointment_status(id, 'cumplido') from one$$, 'MT002', null,
  'uno pendiente no se da por cumplido');
select lives_ok($$select change_appointment_status(id, 'confirmado') from one$$, 'el empleado confirma');
select lives_ok($$select change_appointment_status(id, 'cancelado') from one$$, 'y cancela');
select throws_ok($$select change_appointment_status(id, 'confirmado') from one$$, 'MT002', null,
  'uno cancelado no vuelve');
set local role service_role;
select is(pg_temp.slots('a1', 2), 8::bigint, 'cancelar libera el lugar');

-- Días cerrados
set local role authenticated;
select lives_ok($$insert into closed_days values ('10000000-0000-0000-0000-000000000000',
  (now() at time zone 'America/Argentina/Buenos_Aires')::date + 3)$$, 'cierra un día');
select throws_ok($$insert into closed_days values ('20000000-0000-0000-0000-000000000000', '2030-01-01')$$,
  '42501', null, 'no cierra días de otro negocio');
set local role service_role;
select is(pg_temp.slots('a1', 3), 0::bigint, 'un día cerrado no se ofrece');

-- Cuándo no se puede reservar
reset role;
update booking_settings set online_enabled = false;
set local role service_role;
select results_eq($$select is_open from booking_page('corte-fino')$$, array[false], 'con las reservas apagadas, la página avisa');
select is_empty($$select 1 from booking_services('corte-fino')$$, 'y no muestra servicios');
select throws_ok($$select pg_temp.request(pg_temp.at_time(5, '09:00'), '1144444444')$$, '42501', null, 'ni deja reservar');
reset role;
update booking_settings set online_enabled = true;
update organizations set status = 'suspendido' where slug = 'corte-fino';
set local role service_role;
select results_eq($$select is_open from booking_page('corte-fino')$$, array[false], 'un negocio suspendido no toma reservas');
reset role;
update organizations set status = 'activo' where slug = 'corte-fino';
update organization_modules set enabled = false where module_key = 'turnos';
set local role service_role;
select is(pg_temp.slots('a1', 5), 0::bigint, 'con Turnos apagado no hay horarios');
set local role authenticated;
select is_empty('select 1 from appointments union all select 1 from services', 'con Turnos apagado no se ve nada');
select throws_ok($$select pg_temp.book('a1', pg_temp.at_time(6, '09:00'))$$, '42501', null, 'ni se dan turnos');

select * from finish();
rollback;
