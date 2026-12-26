-- Módulo Turnos: servicios, horarios, agenda y reservas online.
--
-- La agenda no se escribe directo: dar un turno depende de que haya lugar, y dos
-- personas pueden pedir la misma hora a la vez. Pasa por las funciones de abajo.
--
-- La página pública no abre ningún permiso para anon. Sus funciones (las que terminan
-- en "Reservas online") solo las ejecuta el servidor, con la clave secreta.

create type public.appointment_status as enum
  ('pendiente', 'confirmado', 'cancelado', 'cumplido');

-- Tablas ---------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  -- Sin precio, la página de reservas no muestra ninguno.
  price numeric(12, 2) check (price > 0),
  created_at timestamptz not null default now(),
  -- No se borra: los turnos viejos lo siguen nombrando.
  archived_at timestamptz
);
create index services_organization_id_name_idx on public.services (organization_id, name);

create table public.booking_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  -- Cuántos turnos puede haber a la misma hora: cuántas personas atienden.
  capacity integer not null default 1 check (capacity between 1 and 20),
  online_enabled boolean not null default true
);

-- Un día sin fila no se atiende. El segundo tramo es para el que corta al mediodía.
create table public.opening_hours (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- 1 es lunes y 7 es domingo, como isodow.
  weekday integer not null check (weekday between 1 and 7),
  opens_at time not null,
  closes_at time not null,
  reopens_at time,
  recloses_at time,
  primary key (organization_id, weekday),
  constraint opening_hours_in_order check (
    opens_at < closes_at
    and num_nulls(reopens_at, recloses_at) in (0, 2)
    and (reopens_at is null or (closes_at < reopens_at and reopens_at < recloses_at))
  )
);

-- Feriados y vacaciones. No toca los turnos que ya estaban: solo deja de ofrecer el día.
create table public.closed_days (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  day date not null,
  primary key (organization_id, day)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id),
  service_id uuid not null references public.services (id),
  -- Copia: si mañana cambia el servicio, este turno sigue diciendo lo que se reservó.
  service_name text not null,
  price numeric(12, 2),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null,
  -- El nombre que se escribió en la página pública. Sin valor, lo cargó el negocio.
  -- Puede no ser el del cliente: una madre reserva para el hijo con su teléfono.
  booked_online_as text check (char_length(booked_online_as) between 1 and 80),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  constraint appointments_duration check (
    ends_at > starts_at and ends_at <= starts_at + interval '8 hours'
  )
);
create index appointments_organization_id_starts_at_idx
  on public.appointments (organization_id, starts_at);
create index appointments_customer_id_idx on public.appointments (customer_id);
create index appointments_service_id_idx on public.appointments (service_id);

-- Seguridad por fila ---------------------------------------------------------
alter table public.services enable row level security;
alter table public.booking_settings enable row level security;
alter table public.opening_hours enable row level security;
alter table public.closed_days enable row level security;
alter table public.appointments enable row level security;

grant select on
  public.services, public.booking_settings, public.opening_hours,
  public.closed_days, public.appointments
to authenticated;
grant insert (organization_id, name, duration_minutes, price) on public.services to authenticated;
grant update (name, duration_minutes, price, archived_at) on public.services to authenticated;
grant insert, delete on public.closed_days to authenticated;

create policy "Operar servicios" on public.services
  for all to authenticated
  using (private.has_module(organization_id, 'turnos'))
  with check (private.has_module(organization_id, 'turnos'));
create policy "Operar los días cerrados" on public.closed_days
  for all to authenticated
  using (private.has_module(organization_id, 'turnos'))
  with check (private.has_module(organization_id, 'turnos'));
create policy "Ver la configuración de turnos" on public.booking_settings
  for select to authenticated
  using (private.has_module(organization_id, 'turnos'));
create policy "Ver los horarios" on public.opening_hours
  for select to authenticated
  using (private.has_module(organization_id, 'turnos'));
create policy "Ver la agenda" on public.appointments
  for select to authenticated
  using (private.has_module(organization_id, 'turnos'));

-- Piezas internas ------------------------------------------------------------
-- No verifican permisos: solo las llaman las funciones de este archivo, que ya lo hicieron.
--
-- Errores propios, para que la app muestre un mensaje claro:
--   MT001  no hay lugar en ese horario
--   MT002  el turno no puede pasar a ese estado
--   MT003  ese teléfono ya tiene varios turnos pedidos
--   MT004  el servicio no existe o ya no está en la lista
--   MT005  el cliente no existe o ya no está en la lista

-- Cuántos turnos llegan a coincidir en algún momento del intervalo. No alcanza con contar
-- los que lo tocan: uno de 9 a 9:30 y otro de 9:30 a 10 ocupan a una sola persona.
create function private.busiest_moment(
  p_organization_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns bigint
language sql
stable
set search_path = ''
as $$
  with overlapping as (
    select starts_at, ends_at
    from public.appointments
    where organization_id = p_organization_id
      and status <> 'cancelado'
      -- Ninguno dura más de 8 horas: así no recorre todo el historial.
      and starts_at > p_from - interval '8 hours'
      and starts_at < p_to
      and ends_at > p_from
  ),
  -- La cantidad solo sube cuando empieza un turno, así que alcanza con mirar ahí.
  moments as (
    select p_from as moment
    union
    select starts_at from overlapping where starts_at > p_from
  )
  select max((
    select count(*) from overlapping o
    where o.starts_at <= m.moment and o.ends_at > m.moment
  ))
  from moments m;
$$;

-- El cliente con ese teléfono, o uno nuevo. Compara los últimos 10 números porque cada
-- uno lo escribe distinto: "11 5555-5555" y "+54 9 11 5555-5555" son el mismo.
create function private.find_or_create_customer(
  p_organization_id uuid,
  p_name text,
  p_phone text
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  digits text := right(regexp_replace(p_phone, '\D', '', 'g'), 10);
  found_id uuid;
begin
  select id into found_id
  from public.customers
  where organization_id = p_organization_id
    and archived_at is null
    and char_length(digits) = 10
    and right(regexp_replace(phone, '\D', '', 'g'), 10) = digits
  order by created_at
  limit 1;

  if found_id is null then
    insert into public.customers (organization_id, name, phone)
    values (p_organization_id, p_name, p_phone)
    returning id into found_id;
  end if;
  return found_id;
end;
$$;

-- Bloquea la configuración del negocio hasta el final de la transacción: los turnos de un
-- mismo negocio se dan de a uno, y dos personas no se quedan con el último lugar.
create function private.lock_agenda(p_organization_id uuid)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  current_capacity integer;
begin
  insert into public.booking_settings (organization_id)
  values (p_organization_id)
  on conflict (organization_id) do nothing;

  select capacity into current_capacity
  from public.booking_settings
  where organization_id = p_organization_id
  for update;
  return current_capacity;
end;
$$;

create function private.add_appointment(
  p_organization_id uuid,
  p_service_id uuid,
  p_customer_id uuid,
  p_starts_at timestamptz,
  p_status public.appointment_status,
  p_booked_online_as text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  capacity integer := private.lock_agenda(p_organization_id);
  service public.services;
  v_ends_at timestamptz;
  new_id uuid;
begin
  select * into service
  from public.services
  where id = p_service_id and organization_id = p_organization_id and archived_at is null;
  if not found then
    raise exception 'El servicio no existe' using errcode = 'MT004';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => service.duration_minutes);
  if private.busiest_moment(p_organization_id, p_starts_at, v_ends_at) >= capacity then
    raise exception 'No hay lugar en ese horario' using errcode = 'MT001';
  end if;

  insert into public.appointments (
    organization_id, customer_id, service_id, service_name, price,
    starts_at, ends_at, status, booked_online_as
  )
  values (
    p_organization_id, p_customer_id, service.id, service.name, service.price,
    p_starts_at, v_ends_at, p_status, p_booked_online_as
  )
  returning id into new_id;
  return new_id;
end;
$$;

-- Operaciones del negocio ----------------------------------------------------
-- El turno que carga el negocio nace confirmado y puede caer fuera del horario de
-- atención, pero no encima de otro. Lleva un cliente de la lista, o el nombre de uno nuevo.
create function public.book_appointment(
  p_organization_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_id uuid default null,
  p_customer_name text default null,
  p_customer_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_module(p_organization_id, 'turnos') then
    raise exception 'Sin permiso para dar turnos en este negocio' using errcode = '42501';
  end if;

  if p_customer_id is null then
    p_customer_id := private.find_or_create_customer(
      p_organization_id, p_customer_name, p_customer_phone);
  elsif not exists (
    select 1 from public.customers
    where id = p_customer_id
      and organization_id = p_organization_id
      and archived_at is null
  ) then
    raise exception 'El cliente no existe' using errcode = 'MT005';
  end if;

  return private.add_appointment(
    p_organization_id, p_service_id, p_customer_id, p_starts_at, 'confirmado');
end;
$$;

-- Qué cambios de estado se permiten. Cancelado y cumplido son finales.
create table private.appointment_transitions (
  from_status public.appointment_status not null,
  to_status public.appointment_status not null,
  primary key (from_status, to_status)
);
insert into private.appointment_transitions (from_status, to_status) values
  ('pendiente', 'confirmado'),
  ('pendiente', 'cancelado'),
  ('confirmado', 'cumplido'),
  ('confirmado', 'cancelado');

create function public.change_appointment_status(
  p_appointment_id uuid,
  p_status public.appointment_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appointment public.appointments;
begin
  -- "for update": si dos personas lo cambian a la vez, la segunda ve lo que hizo la primera.
  select * into appointment from public.appointments where id = p_appointment_id for update;
  if not found or not private.has_module(appointment.organization_id, 'turnos') then
    raise exception 'Sin permiso para cambiar este turno' using errcode = '42501';
  end if;

  if not exists (
    select 1 from private.appointment_transitions
    where from_status = appointment.status and to_status = p_status
  ) then
    raise exception 'El turno está %', appointment.status using errcode = 'MT002';
  end if;

  update public.appointments set status = p_status where id = p_appointment_id;
end;
$$;

-- Solo el dueño: decide qué ve la gente en el link público. Reemplaza todos los horarios.
-- p_hours: [{"weekday": 1, "opens_at": "09:00", "closes_at": "13:00",
--            "reopens_at": "16:00", "recloses_at": "20:00"}]
create function public.save_booking_settings(
  p_organization_id uuid,
  p_capacity integer,
  p_online_enabled boolean,
  p_hours jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_module(p_organization_id, 'turnos')
    or not private.is_org_admin(p_organization_id)
  then
    raise exception 'Sin permiso para cambiar los horarios' using errcode = '42501';
  end if;

  insert into public.booking_settings (organization_id, capacity, online_enabled)
  values (p_organization_id, p_capacity, p_online_enabled)
  on conflict (organization_id) do update
  set capacity = excluded.capacity, online_enabled = excluded.online_enabled;

  delete from public.opening_hours where organization_id = p_organization_id;
  insert into public.opening_hours (
    organization_id, weekday, opens_at, closes_at, reopens_at, recloses_at
  )
  select p_organization_id, h.weekday, h.opens_at, h.closes_at, h.reopens_at, h.recloses_at
  from jsonb_to_recordset(p_hours) as h (
    weekday integer, opens_at time, closes_at time, reopens_at time, recloses_at time
  );
end;
$$;

-- Reservas online ------------------------------------------------------------
-- Quien reserva no tiene sesión, así que el permiso no es de una persona sino del
-- negocio: activo, con Turnos prendido y con las reservas online habilitadas.

create function private.bookable_organization(p_slug text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select o.id
  from public.organizations o
  join public.organization_modules om
    on om.organization_id = o.id and om.module_key = 'turnos' and om.enabled
  left join public.booking_settings s on s.organization_id = o.id
  where o.slug = p_slug
    and o.status = 'activo'
    and coalesce(s.online_enabled, true);
$$;

-- El nombre del negocio y si toma reservas. Sin fila, el link no existe. No dice por qué
-- no toma reservas: que esté suspendido no es asunto de sus clientes.
create function public.booking_page(p_slug text)
returns table (name text, is_open boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select o.name, private.bookable_organization(o.slug) is not null
  from public.organizations o
  where o.slug = p_slug;
$$;

create function public.booking_services(p_slug text)
returns table (id uuid, name text, duration_minutes integer, price numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.name, s.duration_minutes, s.price
  from public.services s
  where s.organization_id = private.bookable_organization(p_slug)
    and s.archived_at is null
  order by s.name, s.id;
$$;

-- Los horarios libres de los próximos 30 días, desde dentro de una hora. Empiezan cada
-- media hora desde que abre, o más seguido si el servicio es más corto.
create function public.booking_slots(p_slug text, p_service_id uuid)
returns table (starts_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select slot
  from public.services s
  left join public.booking_settings settings on settings.organization_id = s.organization_id
  join public.opening_hours h on h.organization_id = s.organization_id
  cross join lateral (values (h.opens_at, h.closes_at), (h.reopens_at, h.recloses_at))
    as shift (opens_at, closes_at)
  cross join generate_series(0, 30) as days_ahead
  cross join lateral (
    select (now() at time zone 'America/Argentina/Buenos_Aires')::date + days_ahead as day
  ) as calendar
  cross join lateral generate_series(
    (day + shift.opens_at) at time zone 'America/Argentina/Buenos_Aires',
    (day + shift.closes_at) at time zone 'America/Argentina/Buenos_Aires'
      - make_interval(mins => s.duration_minutes),
    make_interval(mins => least(s.duration_minutes, 30))
  ) as slot
  where s.id = p_service_id
    and s.organization_id = private.bookable_organization(p_slug)
    and s.archived_at is null
    and h.weekday = extract(isodow from day)
    and slot > now() + interval '1 hour'
    and not exists (
      select 1 from public.closed_days c
      where c.organization_id = s.organization_id and c.day = calendar.day
    )
    and private.busiest_moment(
      s.organization_id, slot, slot + make_interval(mins => s.duration_minutes)
    ) < coalesce(settings.capacity, 1)
  order by slot;
$$;

-- Pedir un turno desde el link. Queda pendiente hasta que el negocio lo confirme, y
-- mientras tanto guarda el lugar.
create function public.request_appointment(
  p_slug text,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_name text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org_id uuid := private.bookable_organization(p_slug);
  v_customer_id uuid;
begin
  if org_id is null then
    raise exception 'Este negocio no toma reservas online' using errcode = '42501';
  end if;
  if p_phone is null or p_phone !~ '^\d{10}$' then
    raise exception 'El teléfono lleva 10 números' using errcode = '23514';
  end if;

  -- Primero el turno para escribir y después mirar: lo que se vea libre sigue libre al guardar.
  perform private.lock_agenda(org_id);
  if not exists (
    select 1 from public.booking_slots(p_slug, p_service_id) b where b.starts_at = p_starts_at
  ) then
    raise exception 'No hay lugar en ese horario' using errcode = 'MT001';
  end if;

  v_customer_id := private.find_or_create_customer(org_id, p_name, p_phone);
  -- Que una sola persona no llene la agenda.
  if (
    select count(*) from public.appointments a
    where a.customer_id = v_customer_id
      and a.status = 'pendiente'
      and a.starts_at > now()
  ) >= 3 then
    raise exception 'Demasiados turnos pedidos' using errcode = 'MT003';
  end if;

  perform private.add_appointment(
    org_id, p_service_id, v_customer_id, p_starts_at, 'pendiente', p_name);
end;
$$;

-- Permisos de ejecución ------------------------------------------------------
revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.book_appointment(uuid, uuid, timestamptz, uuid, text, text),
  public.change_appointment_status(uuid, public.appointment_status),
  public.save_booking_settings(uuid, integer, boolean, jsonb),
  public.booking_page(text),
  public.booking_services(text),
  public.booking_slots(text, uuid),
  public.request_appointment(text, uuid, timestamptz, text, text)
from public, anon;

grant execute on function
  public.book_appointment(uuid, uuid, timestamptz, uuid, text, text),
  public.change_appointment_status(uuid, public.appointment_status),
  public.save_booking_settings(uuid, integer, boolean, jsonb)
to authenticated;

-- Las de la página pública, solo el servidor. Ni con sesión se las puede llamar directo.
revoke execute on function
  public.booking_page(text),
  public.booking_services(text),
  public.booking_slots(text, uuid),
  public.request_appointment(text, uuid, timestamptz, text, text)
from authenticated;
grant execute on function
  public.booking_page(text),
  public.booking_services(text),
  public.booking_slots(text, uuid),
  public.request_appointment(text, uuid, timestamptz, text, text)
to service_role;
