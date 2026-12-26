# Mostrador

Plataforma para pequeños negocios de Argentina: una sola app, un link por negocio (`/la-vid`) y módulos que se activan según el rubro.

Next.js 16, React, TypeScript, Tailwind, shadcn/ui y Supabase. Se publica en Vercel.

## Levantar el proyecto

Hace falta Node 22 o más nuevo y Docker (para la base local).

```bash
npm install
npm run db:start            # base local; al terminar muestra la URL y la clave "publishable"
cp .env.example .env.local  # pegar la clave ahí
npm run dev                 # http://localhost:3000
```

Para usar el proyecto de la nube en lugar de la base local, poné su URL y su clave publishable en `.env.local`.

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

## Tablas y permisos

Las migraciones están en `supabase/migrations`: son como las de Flyway, archivos SQL que corren en orden y no se editan una vez aplicados. Para cambiar algo se crea otra con `npx supabase migration new nombre`, y después se corre `npm run db:reset`, `npm run db:test` y `npm run db:types`.

| Tabla | Qué guarda | Quién la ve | Quién la cambia |
| --- | --- | --- | --- |
| `organizations` | Negocios | Sus miembros | Superadmin |
| `modules` | Catálogo de módulos | Cualquiera con sesión | Solo una migración |
| `organization_modules` | Módulos de cada negocio | Sus miembros | Superadmin |
| `memberships` | Quién pertenece a cada negocio y con qué rol | Cada uno la suya; el admin, las de su negocio | Superadmin |

El superadmin ve estas cuatro tablas completas, pero no los datos de los módulos (ventas, clientes) de un negocio al que no pertenece.

La seguridad por fila es un filtro que Postgres agrega a cada consulta, como si Spring Security sumara un `where` a todos tus repositorios. Si una página se olvida de filtrar por negocio, la base igual devuelve solo lo permitido.

Activar un módulo activa los que necesita, y desactivarlo desactiva los que dependen de él. Lo hace un trigger, así que vale para cualquier forma de cambiarlo.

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
