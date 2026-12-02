# Vercel Blob — autenticación e identidad por entorno

## Política

La aplicación usa dos modalidades excluyentes:

- Local y `VERCEL_ENV=development`: `BLOB_READ_WRITE_TOKEN` pasado explícitamente al SDK.
- `VERCEL_ENV=preview` y `production`: OIDC administrado por Vercel, sin token estático.

Antes de `put`, `list`, `head` o `del` se validan contexto, credencial e identidad. `BLOB_EXPECTED_STORE_ID` y `BLOB_STORE_ID` deben coincidir exactamente. `BLOB_PRODUCTION_STORE_ID` es obligatorio en todos los entornos: Local, Development y Preview lo rechazan como store activo, mientras Production lo exige.

El OIDC token no contiene el Store ID. La aplicación pasa al SDK el Store ID ya validado y Vercel autoriza que el proyecto y el entorno puedan operar sobre ese store. La aplicación no exige `process.env.VERCEL_OIDC_TOKEN`, no lee manualmente `x-vercel-oidc-token` y no copia, persiste ni pasa el token. `@vercel/blob` lo resuelve desde el contexto del request o desde las variables disponibles y administra su renovación.

Preview y Production no tienen un fallback estático: si el SDK no puede obtener una credencial OIDC válida, la operación falla de forma segura y el error se sanitiza. La validación propia se limita al contexto, las identidades y la prohibición de `BLOB_READ_WRITE_TOKEN`.

Esta protección reduce errores de configuración, pero las variables siguen siendo configurables. El aislamiento efectivo depende también de credenciales separadas y de que cada conexión de Vercel esté limitada a sus ambientes correctos.

## Variables

| Variable | Local | Development | Preview | Production |
| --- | --- | --- | --- | --- |
| `BLOB_EXPECTED_STORE_ID` | Desarrollo | Desarrollo | Desarrollo | Producción |
| `BLOB_STORE_ID` | Desarrollo | Desarrollo | Desarrollo | Producción |
| `BLOB_PRODUCTION_STORE_ID` | Producción | Producción | Producción | Producción |
| `BLOB_READ_WRITE_TOKEN` | Requerido | Requerido | Prohibido | Prohibido |
| `VERCEL_OIDC_TOKEN` | No se utiliza | No se utiliza | Administrado por Vercel; puede llegar en el contexto del request | Administrado por Vercel; puede llegar en el contexto del request |
| `BLOB_WEBHOOK_PUBLIC_KEY` | No requerido | Gestionado por conexión | Gestionado por conexión | Gestionado por conexión |

Un OIDC token obtenido mediante `vercel env pull` puede coexistir localmente, pero el modo Local/Development pasa el token estático de forma explícita y no hace fallback a OIDC. Preview y Production bloquean cualquier `BLOB_READ_WRITE_TOKEN` antes de llamar al SDK.

La compatibilidad efectiva con `vercel dev` debe verificarse manualmente: el proceso debe seleccionar `development` y conservar el token estático local. La autenticación OIDC real sólo puede aprobarse después de un deployment Preview, porque los tests unitarios usan el SDK mockeado y no reproducen el contexto de request de Vercel.

## Conexiones en Vercel

1. En `alcohol-rockeria-imagenes-dev`, conectar Preview y, si se necesita `vercel env pull`, Development. No conectar Production.
2. En `alcohol-rockeria-imagenes`, conectar únicamente Production.
3. En ambas conexiones, usar OIDC y desactivar la generación de la variable estática para Preview/Production.
4. Mantener `BLOB_EXPECTED_STORE_ID` y `BLOB_PRODUCTION_STORE_ID` como variables manuales con alcance por entorno.
5. Verificar que la conexión provea `BLOB_STORE_ID` y que Vercel gestione `VERCEL_OIDC_TOKEN`.

Si la conexión no permite generar el token sólo para Development, no habilitar su generación automática. El token del store de desarrollo se conserva manualmente sólo en `.env.local`.

## Transición segura

1. Mantener activos los tokens existentes.
2. Actualizar las conexiones a OIDC y revisar el alcance de ambientes.
3. Desplegar primero a Preview conservando la credencial activa, pero retirando su variable de Preview.
4. Probar listado, carga idempotente, recuperación, compensación y borrado en el store de desarrollo.
5. En Production, retirar la variable estática y redesplegar; verificar OIDC mediante `list` limitado y `head` de sólo lectura.
6. Tras un período estable, revocar el token productivo si no tiene otros consumidores. Mantener activo el token del store de desarrollo mientras sea necesario localmente.

Estas acciones son diferentes:

- **Retirar una variable:** deja de inyectar el valor en nuevos deployments; no invalida el token.
- **Desactivar su generación automática:** cambia la conexión para que no vuelva a crear `BLOB_READ_WRITE_TOKEN`; tampoco revoca el token existente.
- **Revocar la credencial:** invalida el token en el servicio y puede afectar otros consumidores.
- **Redesplegar:** crea funciones con el nuevo conjunto de variables; un deployment existente conserva su configuración anterior.

## Rollback

Si OIDC falla, reponer temporalmente `BLOB_READ_WRITE_TOKEN` en el entorno afectado, restaurar la versión anterior y redesplegar. No revocar tokens ni desconectar stores hasta completar la validación. Preview debe validarse primero; Production no requiere escrituras para comprobar autenticación e identidad.

## Límites

El repositorio no controla scripts externos, el dashboard, deployments antiguos ni conexiones configuradas directamente fuera del proyecto. `BLOB_WEBHOOK_PUBLIC_KEY` no se usa actualmente porque no existen callbacks ni uploads presignados.

## Referencias heredadas

La clasificación diferencia una URL propia, productiva, externa o inválida. Local
y Preview nunca envían una URL productiva a `del`; una eliminación administrativa
sólo desvincula esa fila y conserva el archivo original.

Las ramas Neon creadas desde Production deben ejecutar el procedimiento de
[`materializacion-imagenes-heredadas.md`](materializacion-imagenes-heredadas.md)
antes de habilitar operaciones destructivas.

## Eliminaciones y auditoría

Las eliminaciones de imágenes validan además que el pathname pertenezca al
producto y a uno de los dos prefijos autorizados. PostgreSQL confirma primero; Blob
se limpia después y sólo si ninguna referencia vigente utiliza la misma URL. Un
fallo posterior de Blob puede dejar un archivo huérfano, pero nunca revierte ni
disfraza una eliminación ya confirmada en PostgreSQL.

El procedimiento completo, los errores parciales, las confirmaciones y el auditor
de sólo lectura se documentan en
[`eliminacion-segura-imagenes.md`](eliminacion-segura-imagenes.md).
