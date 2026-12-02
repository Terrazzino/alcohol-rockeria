# Materialización de imágenes heredadas

## Objetivo

Cuando una rama no productiva de Neon nace desde Production, las filas de
`imagenes_producto` conservan las URLs públicas del Blob Store productivo. La
herramienta de materialización copia esos archivos al store Development y cambia
únicamente `ruta_imagen` en Neon Development.

No mueve ni elimina archivos de Production. Las descargas productivas son HTTPS
públicas de sólo lectura y nunca utilizan credenciales productivas.

## Barreras

- sólo se ejecuta en contexto local;
- Neon debe superar la validación central de identidad y no puede ser Production;
- el store activo debe ser Development y distinto del store productivo declarado;
- el token estático local debe pertenecer al store activo;
- sólo se copian URLs cuyo hostname coincide exactamente con el store productivo;
- las descargas no siguen redirects, tienen un timeout de 10 segundos y un límite
  efectivo de 4 MB;
- JPEG, PNG, WebP y AVIF se reconocen por su firma binaria, no sólo por el header;
- los destinos son deterministas y se crean con `allowOverwrite: false`;
- el cambio de referencias usa compare-and-swap dentro de una transacción
  serializable;
- los posibles huérfanos sólo se informan y nunca se eliminan automáticamente.

## Dry-run

El modo predeterminado es estrictamente de sólo lectura:

```powershell
npm run images:materialize
```

También puede declararse de forma explícita:

```powershell
npm run images:materialize -- --dry-run
```

El dry-run consulta Neon Development, descarga y valida las imágenes públicas,
consulta Blob Development mediante `head/list` y prepara el plan. No llama a
`put`, no actualiza PostgreSQL y no elimina archivos.

## Ejecución real

Sólo después de revisar y aprobar el dry-run:

```powershell
npm run images:materialize -- --apply --confirm-development
```

La doble opción evita una ejecución real accidental. Si dos procesos compiten,
ambos calculan el mismo pathname. Uno crea el archivo y el otro debe recuperarlo,
validar su contenido y continuar sin sobrescribirlo. La actualización de cada fila
exige que la URL anterior siga siendo la observada; un cambio concurrente distinto
revierte la transacción completa.

## Pathnames

Los archivos se almacenan bajo:

```text
migraciones/imagenes-heredadas/v1/{productoId}/{imagenId}-{sha256}.{extension}
```

El SHA-256 se calcula sobre los bytes descargados. Un destino existente se vuelve
a descargar y debe coincidir en hash, tipo real y tamaño antes de reutilizarse.

## Errores parciales y huérfanos

Las copias se preparan antes del corte transaccional de referencias. Si una descarga
o una copia falla, PostgreSQL no cambia. Los archivos ya preparados permanecen en
Development y una reejecución los reutiliza.

La reconciliación lista exclusivamente el prefijo de materialización. Un objeto se
informa como posible huérfano sólo si:

- pertenece al store activo;
- no está referenciado en `imagenes_producto`;
- no forma parte del plan actual;
- tiene al menos siete días de antigüedad.

Este informe no autoriza su eliminación. La herramienta no contiene ninguna
operación de limpieza automática.

La auditoría general de sólo lectura para este prefijo y para los archivos
ordinarios bajo `productos/` se ejecuta por separado con
`npm run images:audit-orphans`; su procedimiento está documentado en
[`eliminacion-segura-imagenes.md`](eliminacion-segura-imagenes.md).

## Procedimiento para futuras ramas Neon

1. Crear la rama no productiva.
2. Configurar y verificar endpoint Neon y Blob Store no productivos.
3. Mantener bloqueadas las operaciones administrativas destructivas.
4. Ejecutar el dry-run y revisar referencias propias, productivas, externas e
   inválidas.
5. Autorizar y ejecutar la materialización.
6. Repetir el dry-run.
7. Exigir cero referencias productivas antes de habilitar escrituras y QA.
8. Conservar Production sin cambios.

La creación de una rama de Neon copia datos, no objetos Blob. Por eso esta etapa es
obligatoria cada vez que una rama hereda filas con URLs productivas.
