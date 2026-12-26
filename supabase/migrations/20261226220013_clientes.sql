-- Módulo Clientes.

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  phone text check (char_length(phone) between 1 and 30),
  notes text check (char_length(notes) between 1 and 500),
  created_at timestamptz not null default now(),
  -- Un cliente no se borra, se saca de la lista: sus ventas conservan el nombre.
  archived_at timestamptz
);
create index customers_organization_id_name_idx on public.customers (organization_id, name);

alter table public.customers enable row level security;
-- Permisos por columna: un cliente no se puede pasar a otro negocio.
grant select on public.customers to authenticated;
grant insert (organization_id, name, phone, notes) on public.customers to authenticated;
grant update (name, phone, notes, archived_at) on public.customers to authenticated;

create policy "Operar clientes" on public.customers
  for all to authenticated
  using (private.has_module(organization_id, 'clientes'))
  with check (private.has_module(organization_id, 'clientes'));
