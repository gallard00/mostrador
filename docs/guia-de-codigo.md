# Guía de código

Cómo escribimos el código de Mostrador. Vale para todo lo nuevo y para lo que se toque de lo viejo.

Los principios y los patrones salen de *Sumérgete en los patrones de diseño*, de Alexander Shvets. Acá están resumidos con palabras propias y aplicados a Next.js, TypeScript y Postgres. El libro explica cada uno con diagramas y ejemplos.

**La regla que manda sobre las demás:** un patrón se usa cuando ya existe el problema que resuelve. El propio libro avisa que aplicarlos de más complica el código. Con dos variantes que casi no cambian, un `if` está bien.

## Dónde va cada cosa

```
src/app/         pantallas y sus Server Actions   (como los @Controller)
src/components/  piezas visuales compartidas
src/lib/         sesión, permisos, Supabase       (como los @Service y @Configuration)
supabase/        tablas, permisos y transacciones
```

Las dependencias van en un solo sentido: `app` usa `components` y `lib`, `components` usa `lib`, y `lib` no usa a ninguno de los dos. ESLint lo controla en `npm run lint`.

Lo que usa una sola pantalla vive al lado de esa pantalla. Pasa a `components` o a `lib` cuando lo necesita una segunda.

## Código limpio

- **Nombres que explican.** Código en inglés; textos, comentarios y claves de módulos en castellano. `redirectFor(visit, visitor)` dice qué hace; `handleData(d)` no.
- **Una función, una tarea.** Si para describirla hace falta decir "y además", son dos.
- **Cortar temprano.** Primero los casos que terminan (`if (!user) return null`) y después el camino normal, sin `else` anidados.
- **Separar decidir de hacer.** Las reglas van en funciones puras, que reciben datos y devuelven un resultado. Leer cookies, consultar la base o redirigir va afuera. Así la regla se prueba sin levantar nada.
- **Duplicar dos veces se tolera, tres no.** La excepción son las reglas de negocio y de permisos, que viven en un solo lugar desde el principio.
- **Los comentarios cuentan el porqué.** El qué lo dice el código.
- **Los errores no se tapan.** Los esperables vuelven como un mensaje claro para el usuario. Los inesperados se registran con `console.error`, sin datos personales. Un `catch` vacío lleva un comentario que lo justifique.
- **Sin `any`.** Lo que viene de afuera (formularios, URL, variables de entorno) entra como `unknown` o `FormData` y se valida con Zod.
- **Nada por las dudas.** No se agregan opciones, parámetros ni capas que nadie usa todavía.
- **Cada regla con su prueba.** Permisos en `supabase/tests`, reglas de TypeScript en un `.test.ts` al lado del archivo.

## Principios

| Principio | En este proyecto |
| --- | --- |
| Encapsular lo que varía | Lo que cambia por rubro o por módulo va en datos (`modules`, plantillas), no en `if` repartidos por las pantallas |
| Programar contra una interfaz | Una función pide solo lo que usa: `isSuperadmin` recibe `{ app_metadata }`, no el usuario entero de Supabase |
| Componer en lugar de heredar | En React no se heredan componentes: se pasan `children` y props. `FormField` recibe el campo que tiene que mostrar |
| **S** Una sola razón para cambiar | `proxy.ts` renueva la sesión, `access-rules.ts` decide a dónde va cada uno |
| **O** Extender sin modificar | Agregar un módulo es agregar una carpeta y una migración, sin tocar los demás |
| **L** Lo específico sirve donde va lo general | `PasswordInput` acepta las mismas props que `Input` y se puede usar en su lugar |
| **I** Interfaces chicas | Un componente recibe `name` y `slug`, no la organización completa, si solo muestra eso |
| **D** Depender de abstracciones | `lib` no conoce las pantallas. Un componente compartido recibe la acción por props o la toma de `lib` |

## Los 22 patrones

En TypeScript muchos patrones no necesitan clases: una función reemplaza a una jerarquía entera. No escribimos `AbstractFactory` ni `getInstance()` para que el código "tenga patrones".

### Los que ya usamos

| Patrón | Qué resuelve | Dónde está |
| --- | --- | --- |
| Chain of Responsibility | Controles en orden, donde cualquiera puede cortar | `redirectFor()` en `src/lib/auth/access-rules.ts`. Es la cadena de filtros de Spring Security escrita con `return` tempranos |
| Facade | Una entrada simple a algo complicado | `requireUser()` y `requireSuperadmin()` esconden cookies, tokens y claims |
| Adapter | Conectar dos cosas que no encajan | `createClient()` en `src/lib/supabase/server.ts` traduce las cookies de Next a lo que espera Supabase |
| Proxy | Controlar o guardar el acceso sin que se note | `src/proxy.ts` antes de cada página, y `cache()` en `getCurrentUser`, que recuerda la respuesta durante el request |
| Command | Un pedido con todos sus datos, separado de quien lo ejecuta | Las Server Actions: el formulario manda un `FormData` y no sabe qué pasa después |
| Observer | Avisar de un cambio sin conocer a quién le interesa | El trigger `sync_module_dependencies`, que prende y apaga las dependencias de un módulo, y `take_sold_stock` y `record_credit_sale`, que descuentan el stock y anotan lo fiado sin que Caja lo sepa |
| Factory Method | Crear objetos sin que quien los usa sepa cuáles son | `buildMenu()` recibe los módulos activos y devuelve los ítems de sus manifiestos. El manifiesto cumple el papel de una clase `@Configuration` |
| Composite | Tratar igual a una pieza y a un grupo | El árbol de componentes de React |
| Facade, en la base | Una operación que toca varias tablas | `create_organization`, `register_sale` y `close_cash_session`: una función de Postgres por operación |
| State | Que cada estado permita solo ciertos cambios | Los turnos: `private.appointment_transitions` en la base y `NEXT_STATUSES` en la pantalla. Clases por estado, solo si cada uno suma mucha lógica |

### Los que van a hacer falta

| Patrón | Cuándo | Cómo |
| --- | --- | --- |
| Strategy | Medios de pago en Caja, si cada uno calcula distinto | `Record<PaymentMethod, (total) => ...>`. TypeScript avisa si falta uno |
| Prototype | Plantillas de módulos por rubro | Una lista fija por rubro que se copia y se edita en el alta |
| Template Method | Varias Server Actions que repiten validar, verificar permiso, ejecutar y responder | Una función que recibe el paso que cambia. Recién cuando haya tres iguales |
| Decorator | Sumar algo a muchas acciones, como un registro de auditoría | Una función que envuelve a otra y respeta su firma, como un aspecto de Spring AOP |
| Mediator | Un formulario donde los campos dependen entre sí, como la venta | El estado vive en el formulario y los campos solo avisan. Con mucho estado, `useReducer` |

### Los que por ahora no

| Patrón | Por qué |
| --- | --- |
| Singleton | **Prohibido para el cliente de Supabase:** lleva la sesión del usuario, y compartirlo entre requests podría mezclar datos de dos negocios. Para configuración fija alcanza un módulo de TypeScript, como `env.ts` |
| Builder | Un objeto con campos opcionales hace lo mismo. Para consultas, Supabase ya trae uno: `.from().select().eq()` |
| Abstract Factory | No tenemos familias de objetos que tengan que combinar entre sí |
| Bridge | Las dos dimensiones que tenemos, rubro y módulos, ya están separadas en la base |
| Iterator | Viene con el lenguaje: `for...of`, `map` |
| Memento | Una venta no se deshace volviendo atrás: se registra una anulación, y queda el historial |
| Flyweight | Sirve para ahorrar memoria con miles de objetos iguales. No es nuestro caso |
| Visitor | Un `switch` sobre una unión de tipos resuelve lo mismo, y TypeScript avisa si falta un caso |

## Formularios

- `validate()` (`src/lib/forms.ts`) aplica un esquema de Zod y devuelve los datos o un error por campo.
- `useValidatedForm()` (`src/components`) valida en el celular, envía a la Server Action y junta los errores de los dos lados.
- `SearchableList` es la lista con buscador de Clientes, Productos y Stock. `ChoicePicker` son las opciones que se eligen con un toque.
- Las cantidades se leen con `parseQuantity()` y se muestran con `formatQuantity()`, según el producto se venda por unidad o por kilo.
- `CustomerPicker` elige un cliente de la lista. `ShareMessage` muestra un texto para mandar por WhatsApp o copiar.
- `MethodPicker` elige el medio de pago. Los medios están en `src/lib/payments/methods.ts`: `MONEY_METHODS` son los que traen plata, sin el fiado.
- `Collapsible` esconde lo que se usa poco.
- Un teléfono que tiene que estar completo se lee con `parsePhone()`.
- Los montos se escriben en `MoneyInput`, se leen con `parseMoney()` y se muestran con `formatMoney()`. Las fechas, con `src/lib/dates.ts`, que usa la hora de Buenos Aires.

## Reglas que no se negocian

- Cada página y cada Server Action privada verifica el permiso adentro. El proxy y el layout son comodidad para el usuario, no seguridad.
- El cliente de Supabase se crea en cada request.
- Todo formulario se valida en el servidor, aunque ya se haya validado en el celular.
- Lo que toca varias tablas va en una función de Postgres.
- Los montos se suman en Postgres, con `numeric`. En JavaScript, `0.1 + 0.2` no da `0.3`.
- Ningún módulo importa archivos internos de otro.

## Antes de subir un cambio

1. ¿Se entiende sin que nadie lo explique?
2. ¿Hay algo que se pueda borrar?
3. Si agregaste un patrón, ¿qué problema de hoy resuelve?
4. ¿Pasan `npm test`, `npm run lint`, `npm run typecheck` y `npm run build`?
