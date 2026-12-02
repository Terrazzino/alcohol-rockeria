# Eliminación segura de imágenes y productos

## Orden y alcance

Las eliminaciones administrativas siguen el orden PostgreSQL → Blob:

1. se exige un administrador activo y una confirmación server-side exacta para
   el tipo e ID del recurso;
2. PostgreSQL elimina la imagen o el producto dentro de una transacción;
3. al eliminar un producto, las FK eliminan por cascada sus imágenes y variantes;
4. se comprueba que cada URL ya no esté referenciada por otro registro;
5. se validan identidad, hostname, producto y pathname;
6. sólo entonces se solicita a Blob la eliminación del archivo propio.

La confirmación server-side complementa el diálogo visual y evita invocaciones
accidentales incompletas. No es un nonce, no protege por sí sola contra un actor
autorizado y nunca sustituye la autenticación ni la verificación de administrador
activo.

## Pathnames autorizados

Sólo se admiten archivos de imagen con un único segmento final bajo:

```text
productos/{productoId}/{archivo}
migraciones/imagenes-heredadas/v1/{productoId}/{archivo}
```

El UUID del pathname debe coincidir exactamente con el producto involucrado. Se
bloquean otros prefijos, subdirectorios adicionales, extensiones no admitidas,
secuencias `..`, escapes, barras codificadas y rutas de otro producto. Esta barrera
se aplica también a compensaciones de cargas fallidas.

La base actual impone unicidad sobre `ruta_imagen`, pero antes de borrar se vuelve
a consultar PostgreSQL. Si la URL continúa referenciada, el registro solicitado ya
puede haberse eliminado, pero el archivo se conserva.

## Errores parciales

No existe una transacción distribuida entre PostgreSQL y Blob:

- si PostgreSQL falla, no se solicita el borrado Blob;
- si PostgreSQL confirma y Blob falla, la referencia desaparece y puede quedar un
  archivo huérfano;
- en una eliminación de producto, cada archivo se limpia de forma independiente y
  se informa la cantidad de fallos;
- no se reintenta ni elimina automáticamente ningún archivo.

Antes de una prueba destructiva se deben registrar los pathnames involucrados. Si
hay un fallo parcial, se detiene el QA, se conserva la evidencia y cualquier
corrección requiere autorización independiente.

## Auditoría de posibles huérfanos

El comando disponible es estrictamente de sólo lectura:

```powershell
npm run images:audit-orphans
```

No acepta `--apply` ni otras opciones. Valida Local, Neon Development, Blob
Development y el token del store activo; falla si detecta Production o una
identidad ambigua. Lista con paginación los prefijos `productos/` y
`migraciones/imagenes-heredadas/v1/`, compara URLs exactas con
`imagenes_producto` e informa objetos sin referencia de al menos siete días.

Una coincidencia es sólo una **posibilidad de huérfano**. El informe no autoriza
eliminarla y la herramienta no importa ni invoca operaciones `put` o `del`.

## QA de los productos de aislamiento

1. Registrar productos, imágenes, variantes y pathnames de
   `PRUEBA AISLAMIENTO DEV` y `PRUEBA AISLAMIENTO PREVIEW`.
2. En localhost, eliminar la imagen de `PRUEBA AISLAMIENTO DEV`; comprobar que el
   producto y sus talles permanezcan y que el blob ordinario desaparezca.
3. Eliminar luego el producto DEV sin imagen y comprobar la cascada de talles.
4. Actualizar el deployment Preview antes de probar el código actual con OIDC.
5. En Preview actualizado, eliminar `PRUEBA AISLAMIENTO PREVIEW` con su imagen y
   comprobar producto, imagen, talles y blob.
6. Confirmar que Remera Jimmy Hendrix, Remera Distorpower y sus imágenes
   materializadas permanecen intactas.
7. Repetir la auditoría de sólo lectura y verificar Production por separado.

La cascada efectiva de PostgreSQL se aprueba durante este QA manual, no mediante
escrituras automatizadas contra Neon.

### Estado aprobado al 2 de diciembre de 2026

- la eliminación individual de la imagen de `PRUEBA AISLAMIENTO DEV` fue aprobada;
- el producto y sus talles permanecieron hasta la confirmación destructiva
  independiente;
- la eliminación posterior del producto DEV fue aprobada y las dos variantes se
  eliminaron por cascada;
- el prefijo Blob del producto quedó vacío y las tres imágenes restantes se
  conservaron;
- las FK efectivas de imágenes y variantes se verificaron como `ON DELETE CASCADE`;
- el auditor informó tres referencias, tres objetos y cero posibles huérfanos;
- `PRUEBA AISLAMIENTO PREVIEW` permanece intacto y pendiente del deployment
  Preview actualizado.
