# Base de datos — Prisma, PostgreSQL y Neon

## Arquitectura

- `prisma/schema.prisma`: modelo fuente de Prisma.
- `prisma/migrations/`: SQL versionado y reproducible.
- `prisma.config.ts`: conexión directa usada por Prisma CLI.
- `src/generated/prisma/`: cliente tipado generado; no se versiona.
- `src/lib/prisma.ts`: instancia reutilizable del cliente para código servidor.
- `src/domain/modelos.ts`: contratos de dominio independientes del ORM.

Prisma Client usa `@prisma/adapter-neon` y la conexión agrupada de `DATABASE_URL`. El cliente se conserva en `globalThis` durante desarrollo para evitar instancias adicionales causadas por hot reload.

No se debe importar `src/lib/prisma.ts` desde Client Components. Las consultas actuales se ejecutan mediante Server Components y Server Actions; los Client Components reciben únicamente los datos públicos o editables que necesitan.

## Variables de entorno

Neon entrega variantes agrupada y directa de la conexión PostgreSQL:

```dotenv
# Runtime serverless de Next.js
DATABASE_URL="postgresql://usuario:clave@ep-proyecto-pooler.region.aws.neon.tech/neondb?sslmode=require"

# Prisma CLI y migraciones
DIRECT_URL="postgresql://usuario:clave@ep-proyecto.region.aws.neon.tech/neondb?sslmode=require"

# Identidad no secreta autorizada en este entorno
DATABASE_EXPECTED_ENDPOINT_ID="ep-proyecto"
DATABASE_EXPECTED_NAME="neondb"

# Endpoint productivo, usado como ancla de prevención en todos los entornos
DATABASE_PRODUCTION_ENDPOINT_ID="ep-produccion"
```

Las URLs contienen credenciales. Deben configurarse en `.env.local` y en el proveedor de despliegue, nunca en el repositorio ni en variables `NEXT_PUBLIC_*`. Los tres valores de identidad no son secretos, pero también deben definirse explícitamente por entorno y nunca llevar el prefijo `NEXT_PUBLIC_`.

## Protección de identidad

Antes de crear un cliente, la aplicación valida de forma centralizada:

- protocolo PostgreSQL y credenciales presentes;
- hostname completo bajo `neon.tech`, sin sufijos anexados;
- endpoint, región y proveedor iguales en ambas conexiones;
- `DATABASE_URL` agrupada y `DIRECT_URL` directa;
- puerto PostgreSQL predeterminado o `5432`;
- nombre exacto de la base autorizada;
- `sslmode=require` o `verify-full`;
- `channel_binding=require` cuando ese parámetro está presente;
- ausencia de parámetros duplicados o no admitidos que puedan reinterpretar host, base, usuario o seguridad.

Los errores exponen sólo un código y una descripción general. Nunca incluyen URLs, usuarios, contraseñas ni parámetros recibidos.

La política de entorno usa las variables de sistema de Vercel:

- Local, Development y Preview rechazan el endpoint declarado en `DATABASE_PRODUCTION_ENDPOINT_ID`;
- Production exige que el endpoint esperado sea exactamente el productivo;
- una ejecución de Vercel sin `VERCEL_ENV` reconocible falla de forma cerrada.

En Vercel se debe habilitar la exposición de variables de sistema para disponer de `VERCEL` y `VERCEL_ENV`. Fuera de Vercel la ejecución se considera local y no puede conectarse a producción. No existe bypass permanente para ejecutar operaciones productivas desde una terminal local.

Esta barrera reduce errores accidentales, incluso cuando se copian juntas las URLs y la identidad esperada. No es una frontera de seguridad absoluta: `DATABASE_PRODUCTION_ENDPOINT_ID`, `VERCEL` y `VERCEL_ENV` son configurables. El aislamiento efectivo continúa dependiendo de credenciales diferentes, permisos mínimos y separación de ramas/proyectos Neon.

`prisma.config.ts` permite omitir por completo las variables durante `npm install`, `npm ci`, `prisma generate` y `prisma validate`; en ese caso exporta la configuración sin datasource y no existe una URL con la que conectarse. Si aparece cualquiera de las cinco variables de PostgreSQL, exige el conjunto completo. Los comandos de migración y Prisma Studio requieren datasource, por lo que fallan antes de una conexión cuando no hay configuración, y la validación central los bloquea cuando la configuración es inválida.

## Flujo de migraciones

```bash
npm run db:validate
npm run db:generate
npm run db:migrate -- --name nombre_del_cambio
npm run db:migrate:deploy
```

- `db:migrate` se usa en desarrollo y necesita `DIRECT_URL`.
- `db:migrate:deploy` aplica migraciones existentes en integración o producción.
- `db:studio` usa la misma conexión directa validada.
- No existe ni se planifica un seed: los datos comerciales se cargarán manualmente mediante los CRUD administrativos.
- Antes de aplicar migraciones se debe confirmar el proyecto y la rama de Neon seleccionados.

El repositorio protege el cliente compartido, la fábrica de clientes, Prisma CLI, migraciones, Studio y la herramienta `admin:crear`. No puede proteger scripts externos, consolas SQL, versiones antiguas desplegadas ni código futuro que use credenciales fuera de estos puntos; esas vías requieren controles operativos y revisión de código.

## Modelo y convenciones

Los modelos y propiedades controlados por el negocio están en español y usan camelCase en Prisma. `@map` y `@@map` mantienen tablas y columnas PostgreSQL en español con `snake_case`.

El esquema incluye:

- `Categoria`
- `Banda`
- `Producto`
- `ImagenProducto`
- `VarianteProducto`
- `ConfiguracionTienda`
- `Administrador`
- enum `EstadoProducto`: `ACTIVO`, `SIN_STOCK`, `OCULTO`

La interfaz comercial denomina `Temática` al modelo físico `Banda`. Se conservan `bandas`, `banda_id`, `SIN_STOCK` y `esta_disponible` para no perder datos ni ejecutar una migración estructural innecesaria. `SIN_STOCK` se interpreta como publicado sin mostrar stock; `esta_disponible` no participa en decisiones del catálogo o carrito.

Los identificadores son UUID generados por PostgreSQL. Los precios usan `Decimal(12, 2)`; no se persisten como `Float` ni como texto. Los timestamps usan `timestamptz` y Prisma mantiene `actualizadoEn` mediante `@updatedAt`.

## Relaciones y borrado

- Una categoría referenciada por productos no puede eliminarse (`RESTRICT`).
- Al eliminar una banda, `bandaId` pasa a `NULL` (`SET NULL`).
- Al eliminar un producto, imágenes y variantes se eliminan en cascada.
- Un índice parcial garantiza una sola imagen principal por producto.
- Un `CHECK` obliga a que `ConfiguracionTienda.id` sea siempre `1`.
- Los diez campos de contenido de `ConfiguracionTienda` aceptan `NULL`; los `CHECK` de contenido existentes se conservan y siguen rechazando valores presentes inválidos, mientras PostgreSQL admite `NULL` en esas expresiones.
- Slugs, SKU, rutas de imagen y correo administrativo poseen unicidad según corresponda.
- Los campos de orden y precios tienen constraints no negativos en la migración.

`rutaImagen` guarda la URL HTTPS pública entregada por Vercel Blob. La carga valida tipo y tamaño en el servidor; la metadata, el orden, el alt text y la imagen principal se administran desde el panel.

## Administración y seguridad

`Administrador` contiene `id`, correo normalizado, `hashContrasena`, nombre opcional, estado activo y timestamps. La contraseña original nunca se almacena. El hash bcrypt tiene un costo de 12 rondas.

Auth.js utiliza sesiones JWT cifradas para identificar al administrador. El acceso protegido vuelve a consultar PostgreSQL para confirmar que el registro sigue activo. No existe registro público; el primer administrador se crea mediante `npm run admin:crear`.

`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` y los hashes deben permanecer exclusivamente del lado servidor. La protección de identidad se ejecuta antes de consultar PostgreSQL, incluido el aprovisionamiento administrativo. Los detalles operativos están en [`docs/autenticacion.md`](autenticacion.md).
