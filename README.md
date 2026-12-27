# Mostrador

Plataforma para pequeños negocios de Argentina: una sola app, un link por negocio (`/la-vid`) y módulos que se activan según el rubro.

Next.js 16, React, TypeScript, Tailwind, shadcn/ui y Supabase. Se publica en Vercel.

## Levantar el proyecto

Hace falta Node 22 o más nuevo y Docker (para la base local).

```bash
npm install
npm run db:start            # base local; al terminar muestra la URL y las claves "publishable" y "secret"
cp .env.example .env.local  # pegar las dos claves ahí
npm run dev                 # http://localhost:3000
```

Para usar el proyecto de la nube en lugar de la base local, poné su URL y sus dos claves en `.env.local`.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Tests |
| `npm run lint` y `npm run typecheck` | Revisión de estilo y de tipos |
| `npm run build` | Compila como en producción |
| `npm run db:stop` | Apaga la base local |
| `npm run db:reset` | Recrea la base local desde las migraciones |
| `npm run db:test` | Prueba los permisos de cada rol en la base local |
| `npm run db:types` | Regenera los tipos de TypeScript desde la base local |

Cómo se escribe el código está en la [guía de código](docs/guia-de-codigo.md).

## Crear el superadmin

1. En Supabase, **Authentication > Users > Add user > Create new user**, con "Auto Confirm User" marcado.
2. En **SQL Editor**, con tu email:

   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "superadmin"}'
   where email = 'tu@email.com';
   ```

3. Ingresá en `/login`. Si ya tenías la sesión abierta, salí y volvé a entrar: el rol viaja en el token y se actualiza al renovarlo.

El rol va en `app_metadata`, que solo se escribe desde el servidor. `user_metadata` lo puede editar cada usuario, así que no sirve para permisos.

## Cómo funciona el login

- `src/proxy.ts` corre antes de cada página, como un filtro de Spring Security: renueva la sesión y manda a `/login` a quien no ingresó. Las reglas de a dónde va cada uno están en `src/lib/auth/access-rules.ts`.
- `requireUser()` y `requireSuperadmin()` (`src/lib/auth/session.ts`) vuelven a controlar adentro de cada página, como `@PreAuthorize` en un método. Cada página y Server Action privada tiene que llamar a la que le corresponda.
- `src/app/login/actions.ts` es una Server Action: una función del servidor que el formulario llama directo, sin escribir un `@RestController`.

## Alta de un negocio

En `/admin/nuevo`. La Server Action `createOrganization` hace dos cosas:

1. Crea la cuenta del dueño con una contraseña temporal (`src/lib/auth/accounts.ts`).
2. Llama a `create_organization`, una función de Postgres que crea el negocio, sus módulos y la membresía del dueño. Corre completa o no corre, como un método `@Transactional`.

Las cuentas las maneja Supabase Auth, que es otro servicio, así que el paso 1 no entra en la transacción del 2. Si el paso 2 falla, la acción borra la cuenta recién creada: es una compensación, lo mismo que harías en Spring después de llamar a una API externa.

El link y la contraseña se muestran una sola vez. Si se pierden, en la página del negocio se genera otra contraseña temporal.

**Primer ingreso.** La cuenta nace con `must_change_password` en `app_metadata`. Mientras esté, `access-rules.ts` y `requireUser()` mandan a `/login/contrasena`.

**La clave secreta.** Crear cuentas necesita `SUPABASE_SECRET_KEY`, que saltea la seguridad por fila. Solo la usa `src/lib/supabase/admin.ts`, para las cuentas (de dueños y de empleados) y para las [reservas online](#cómo-funcionan-las-reservas-online). Las tablas se escriben con la sesión de quien ingresó, así que las políticas siguen valiendo. En Vercel va como variable **Sensitive** de Production; en un preview, que no la tiene, no abren `/la-vid/reservar` ni los empleados.

## El link de cada negocio

`/la-vid` abre el negocio con ese slug. Todos usan las mismas pantallas: `[slug]` es un parámetro de la ruta, como `@PathVariable`. En `/`, cada usuario va directo a su negocio, o elige si tiene más de uno.

| Quién abre el link | Qué ve |
| --- | --- |
| Dueño o empleado | El inicio con sus módulos |
| Un empleado al que le quitaron el acceso | "No encontramos este negocio" |
| Dueño o empleado de un negocio suspendido | El aviso de suspensión |
| El superadmin, si no es miembro | Un aviso y el acceso al panel |
| Otro usuario, o un link que no existe | "No encontramos este negocio", igual en los dos casos |

`/la-vid/reservar` es la excepción: es la página de reservas y la abre cualquiera, sin cuenta.

La regla está en `src/lib/organizations/membership-rules.ts`. `requireOrganization(slug)`, `requireOwner(slug)` y `requireModule(slug, clave)` la aplican adentro de cada página y Server Action.

### Empleados

El dueño los maneja en `/la-vid/empleados`. No es un módulo: lo tienen todos los negocios, y solo lo ve el dueño.

- **Sumar uno** funciona como el alta de un negocio: se crea la cuenta con una contraseña temporal y `add_employee` crea la membresía. Si eso falla, se borra la cuenta.
- **Quitar el acceso** no borra nada: apaga `memberships.active`. Lo que registró sigue a su nombre y se le puede devolver. El corte es inmediato, aunque tenga la app abierta, porque `private.is_member()`, `private.is_org_admin()` y `private.has_module()` miran esa columna en cada consulta.
- **Una cuenta, un negocio.** El dueño puede generarle otra contraseña a un empleado, así que una cuenta que también abre otro negocio, o el panel, no se puede sumar. `can_reset_employee_password` lo vuelve a controlar antes de usar la clave secreta.

### Agregar un módulo

Cada módulo es una carpeta en `src/app/[slug]/(privado)/`:

- `manifest.ts`: clave, nombre, ícono, dependencias e ítems de menú. Funciona como una clase `@Configuration`: el módulo se declara y la app arma el menú con eso.
- `layout.tsx`: llama a `requireModule()` y pone el título.
- `loading.tsx`: lo que se ve mientras carga. Sin él, tocar el menú no responde hasta que contesta la base. Va uno en cada subcarpeta con `page.tsx`.
- `page.tsx`: la pantalla. También llama a `requireModule()`, porque al navegar Next no vuelve a ejecutar el layout.

Después se suma una línea en `_modules/registry.ts` y la fila del catálogo en una migración. Un test controla que el manifiesto y el catálogo coincidan.

## Copias de seguridad

Supabase Free no hace copias, así que las saca todos los días el repo privado [mostrador-backups](https://github.com/gallard00/mostrador-backups). Ahí está cómo restaurarlas. Copia los esquemas `public` y `private` y las cuentas: si una migración crea otro esquema, hay que sumarlo en su `backup.sh`.

## Tablas y permisos

Las migraciones están en `supabase/migrations`: son como las de Flyway, archivos SQL que corren en orden y no se editan una vez aplicados. Para cambiar algo se crea otra con `npx supabase migration new nombre`, y después se corre `npm run db:reset`, `npm run db:test` y `npm run db:types`.

| Tabla | Qué guarda | Quién la ve | Quién la cambia |
| --- | --- | --- | --- |
| `organizations` | Negocios | Sus miembros | Superadmin |
| `modules` | Catálogo de módulos | Cualquiera con sesión | Solo una migración |
| `organization_modules` | Módulos de cada negocio | Sus miembros | Superadmin |
| `memberships` | Quién pertenece a cada negocio y con qué rol | Cada uno la suya; el admin, las de su negocio | Superadmin; el dueño, solo a sus empleados, con `add_employee` y `set_employee_access` |

| `customers` | Clientes | Sus miembros, con Clientes activo | Los mismos |
| `cash_sessions` | Cada caja, desde que se abre hasta que se cierra | Sus miembros, con Caja activo | Se abre directo; se cierra con `close_cash_session` |
| `sales`, `payments` y `sale_items` | Ventas, cómo se cobró cada una y qué productos llevó | Sus miembros, con Caja activo | Solo `register_sale` y `void_sale` |
| `cash_withdrawals` | El efectivo que se sacó de cada caja y para qué | Sus miembros, con Caja activo | Solo `register_withdrawal` y `void_withdrawal` |
| `products` | Productos y su precio, por unidad o por kilo | Sus miembros, con Productos activo | Los mismos |
| `stock_levels` | Cuánto hay de cada producto | Sus miembros, con Stock activo | `count_stock`, `add_stock` y las ventas; el aviso de poco stock, directo |
| `stock_movements` | Por qué cambió cada cantidad | Sus miembros, con Stock activo | Se escribe sola con cada cambio |
| `credit_movements` | La libreta: lo que se fió y lo que se pagó | Sus miembros, con Fiado activo; los pagos que entraron en una caja, también con Caja | `add_credit`, `register_credit_payment`, `void_credit_movement` y las ventas |
| `services` | Lo que se puede reservar, cuánto dura y su precio | Sus miembros, con Turnos activo | Los mismos |
| `appointments` | La agenda | Sus miembros, con Turnos activo | `book_appointment`, `change_appointment_status` y las reservas online |
| `opening_hours` y `booking_settings` | Horarios, cuántos atienden a la vez y si se reserva por el link | Sus miembros, con Turnos activo | El dueño, con `save_booking_settings` |
| `closed_days` | Días que no se atiende | Sus miembros, con Turnos activo | Los mismos |

El superadmin ve completas las cuatro primeras, pero no los datos de los módulos (ventas, clientes) de un negocio al que no pertenece.

La seguridad por fila es un filtro que Postgres agrega a cada consulta, como si Spring Security sumara un `where` a todos tus repositorios. Si una página se olvida de filtrar por negocio, la base igual devuelve solo lo permitido.

Activar un módulo activa los que necesita, y desactivarlo desactiva los que dependen de él. Lo hace un trigger, así que vale para cualquier forma de cambiarlo.

### Cómo funciona la Caja

Las ventas no se pueden escribir directo en la tabla: pasan por funciones de Postgres, que son como un `@Service` con `@Transactional`. Cada una verifica el permiso adentro y corre completa o no corre.

- **Vender** (`register_sale`) guarda la venta, sus cobros y sus productos en la caja abierta. El total es la suma de los cobros y la hace la base. Puede no coincidir con los productos: hay descuentos y cosas sin cargar.
- **Anular** (`void_sale`) la marca como anulada y deja de sumar. Solo el dueño, y solo con la caja abierta.
- **Retirar** (`register_withdrawal`) anota efectivo que sale sin ser una venta, como un pago a un proveedor. Baja el efectivo que tiene que haber, no lo vendido, y no deja sacar más de lo que hay. Lo puede hacer un empleado; anularlo (`void_withdrawal`), solo el dueño y con la caja abierta.
- **Cerrar** (`close_cash_session`) guarda el efectivo que tenía que haber, el que se contó y la diferencia. Después no cambia más.

Vender y cerrar bloquean la fila de la caja (`for share` y `for update`, como un `@Lock` de JPA): si alguien cobra mientras otro cierra, la venta entra antes del cierre o se rechaza, pero nunca queda afuera de la cuenta. Un índice único impide que un negocio tenga dos cajas abiertas.

### Cómo se descuenta el stock

Caja no sabe que Stock existe. Dos triggers escuchan las ventas, como un `@EventListener` de Spring, y corren en la misma transacción: si algo falla, no queda ni la venta ni el descuento.

- **Al vender**, `take_sold_stock` descuenta cada producto que lleva stock. Uno que nunca se contó se vende igual y no descuenta nada.
- **Al anular**, `return_voided_stock` devuelve exactamente lo que esa venta había descontado.
- **El stock puede quedar negativo.** Si el producto está en el mostrador se tiene que poder vender, aunque la cuenta esté mal. La pantalla avisa que hay que contar de nuevo.

Cada venta toca los productos siempre en el mismo orden. Así dos ventas a la vez con los mismos productos esperan su turno en lugar de trabarse (un *deadlock*).

### Cómo funciona el fiado

Lo que debe un cliente no se guarda en ningún lado: es la suma de sus movimientos sin anular, y la hace la base.

- **Vender fiado** es cobrar con el medio "fiado", todo o una parte. Caja guarda la venta como siempre, y el trigger `record_credit_sale` la anota en la cuenta del cliente, en la misma transacción. Cuenta como vendido, pero no como efectivo.
- **Anular esa venta** también la saca de la cuenta (`void_credit_sale`). Si el cliente ya la había pagado, le queda saldo a favor.
- **Cobrar una deuda** (`register_credit_payment`) no es una venta: la plata entra en la caja abierta y suma al efectivo que tiene que haber. No deja cobrar más de lo que debe, y dos pagos a la vez del mismo cliente esperan su turno.
- **Anotar sin vender** (`add_credit`) es para lo que ya debía de antes, o para un negocio sin Caja.
- **Eliminar a un cliente** que debe no borra su deuda: sigue en Fiado y se le puede cobrar.

Para saber cuánta plata entró, hay que dejar afuera `payments.method = 'fiado'` y sumar los pagos de `credit_movements`.

### Cómo funcionan los turnos

- **No se pisan.** Dar un turno bloquea la configuración del negocio (`for update`), mira si hay lugar y recién ahí guarda. Si dos personas piden la última hora a la vez, una espera y recibe "ya se ocupó".
- **Cuántos entran a la misma hora** lo dice `capacity`: las personas que atienden. `busiest_moment()` cuenta cuántos turnos llegan a coincidir.
- **Los estados** van de pendiente a confirmado y de ahí a cumplido, o a cancelado. Los cambios permitidos son filas de `private.appointment_transitions`. Un test controla que los botones de la pantalla coincidan.
- **El negocio puede dar turnos fuera de su horario**, pero no encima de otro. Los del link solo caen en los horarios que se ofrecen.

### Cómo funcionan las reservas online

En `/la-vid/reservar`, sin login, un cliente elige servicio, día y hora, y deja su nombre y su celular. El turno queda pendiente y guarda el lugar hasta que el negocio lo confirma o lo cancela.

Como no hay sesión, la seguridad por fila no tiene a quién darle permiso. En lugar de abrirle tablas o funciones a `anon`, la página pasa siempre por el servidor: las funciones de `src/app/[slug]/reservar/actions.ts` llaman con la clave secreta a cuatro funciones de Postgres que solo ella puede ejecutar. Es como un `@RestController` público que delega en un `@Service` interno. Esas funciones controlan que el negocio esté activo, con Turnos prendido y con las reservas habilitadas, y nunca devuelven datos de otros clientes.

Se ofrecen horarios desde dentro de una hora hasta 30 días. Un mismo teléfono puede tener hasta 3 turnos sin confirmar. No hay otro freno para reservas falsas: si aparecen, el dueño puede apagar las reservas online en **Turnos > Horarios y link**.

### Cómo funcionan los Reportes

No tienen tablas: las funciones `report_*` suman lo que guardan Caja, Productos y Turnos, como un `@Query` con `SUM` y `GROUP BY` en un repositorio. Corren con los permisos de quien pregunta, no con `security definer`, así que un reporte nunca muestra más de lo que esa persona puede ver en las tablas.

- Los días son los de Buenos Aires, y una venta anulada no suma.
- Cada período se compara con los mismos días del anterior: del 1 al 26 de diciembre, con el 1 al 26 de noviembre.
- Una venta cuenta en el día en que se cobró, aunque la caja se haya abierto el día anterior.
- Cada pantalla muestra solo lo de los módulos prendidos.

### Agregar la tabla de un módulo

Las tablas nuevas nacen sin permisos para la app: hay que darlos a mano, siempre junto con la seguridad por fila.

```sql
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null
);
create index on public.customers (organization_id);

alter table public.customers enable row level security;
grant select, insert, update on public.customers to authenticated;

create policy "Operar clientes" on public.customers
  for all to authenticated
  using (private.has_module(organization_id, 'clientes'))
  with check (private.has_module(organization_id, 'clientes'));
```

`private.has_module()` da verdadero solo si el usuario pertenece al negocio, el negocio está activo y el módulo está prendido. Para lo que es solo del dueño está `private.is_org_admin()`.

Las funciones nuevas tampoco las puede ejecutar nadie hasta que se lo permitas con `grant execute`.
