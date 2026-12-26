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

- `src/proxy.ts` corre antes de cada página, como un filtro de Spring Security: renueva la sesión y manda a `/login` a quien no ingresó.
- `requireUser()` y `requireSuperadmin()` (`src/lib/auth/session.ts`) vuelven a controlar adentro de cada página, como `@PreAuthorize` en un método. Cada página y Server Action privada tiene que llamar a la que le corresponda.
- `src/app/login/actions.ts` es una Server Action: una función del servidor que el formulario llama directo, sin escribir un `@RestController`.
