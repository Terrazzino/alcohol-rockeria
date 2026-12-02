# Alcohol Rockería

Base web mobile-first para el catálogo administrable de Alcohol Rockería. El MVP permitirá explorar productos y preparar una consulta por WhatsApp; no procesará pagos ni incluirá Mercado Pago.

El desarrollo se organiza estrictamente por las fases definidas en [`docs/roadmap.md`](docs/roadmap.md). Los requisitos funcionales completos están en [`docs/spec.md`](docs/spec.md) y las reglas de trabajo en [`AGENTS.md`](AGENTS.md).

## Estado

Fase 18 en validación final. La carga de productos permite crear o reutilizar categorías y temáticas, administrar talles e imágenes y trabajar sólo con Publicado/Oculto; el carrito reconcilia sus instantáneas antes de WhatsApp. Las entregas 1 a 6 del rediseño UX/UI abarcan el panel y todo el flujo público. Permanecen pendientes la ejecución y aprobación del checklist de QA manual; la Fase 18 no está cerrada y la Fase 19 no se inició.

## Stack

- Next.js con App Router
- React
- TypeScript estricto
- Tailwind CSS
- Prisma ORM
- PostgreSQL en Neon
- Auth.js con credenciales
- Vercel Blob para imágenes de producto
- bcryptjs
- ESLint
- Prettier

Vitest cubre las reglas puras de dominio. Testing Library se reserva para interacciones que requieran pruebas de componentes con DOM.

## Requisitos

- Node.js 20.19 o superior
- npm

## Puesta en marcha

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Luego se puede abrir [http://localhost:3000](http://localhost:3000).

Crear `.env.local` a partir de `.env.example` y completar las conexiones obtenidas desde el botón **Connect** del proyecto en Neon:

```dotenv
DATABASE_URL="postgresql://usuario:clave@ep-proyecto-pooler.region.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://usuario:clave@ep-proyecto.region.aws.neon.tech/neondb?sslmode=require"
DATABASE_EXPECTED_ENDPOINT_ID="ep-proyecto"
DATABASE_EXPECTED_NAME="neondb"
DATABASE_PRODUCTION_ENDPOINT_ID="ep-produccion"
AUTH_SECRET="reemplazar-por-un-secreto-seguro"
BLOB_EXPECTED_STORE_ID="store_reemplazar"
BLOB_STORE_ID="store_reemplazar"
BLOB_PRODUCTION_STORE_ID="store_produccion"
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_reemplazar"
```

`DATABASE_URL` es la conexión agrupada que utiliza la aplicación y `DIRECT_URL` es la conexión directa de Prisma CLI. Ambas se validan antes de construir un cliente: deben pertenecer al endpoint y base declarados en `DATABASE_EXPECTED_ENDPOINT_ID` y `DATABASE_EXPECTED_NAME`. `DATABASE_PRODUCTION_ENDPOINT_ID` identifica el endpoint productivo para bloquearlo desde Local, Development y Preview. Los tres identificadores son metadatos no secretos, pero deben configurarse por entorno.

`AUTH_SECRET` firma y cifra las sesiones; puede generarse con `npx auth secret`. `BLOB_EXPECTED_STORE_ID` debe coincidir exactamente con `BLOB_STORE_ID`; `BLOB_PRODUCTION_STORE_ID` identifica el store productivo para bloquearlo fuera de Production. En Local y Development, el store embebido en `BLOB_READ_WRITE_TOKEN` también debe coincidir. Las conexiones, secretos y tokens son variables exclusivas del servidor y nunca deben usar el prefijo `NEXT_PUBLIC_`.

`npm install`, `npm ci`, `prisma generate` y `prisma validate` funcionan en un clon limpio sin variables de base porque no necesitan conectarse. Si se define siquiera una variable de PostgreSQL, la configuración completa pasa a ser obligatoria. Aplicación, Prisma Studio, migraciones y herramientas administrativas siempre requieren una identidad válida y no usan fallbacks.

## Imágenes de producto

Cada imagen se asocia a un producto y se persiste como archivo público en Vercel Blob, mientras que su URL, texto alternativo, orden y estado principal se guardan en PostgreSQL. Se aceptan JPEG, PNG, WebP y AVIF de hasta 4 MB. La primera imagen de un producto se vuelve principal automáticamente y la base de datos garantiza que no exista más de una principal por producto.

El formulario de producto permite seleccionar varias fotografías y previsualizarlas antes de guardar. Producto, relaciones y talles se confirman primero de forma atómica; luego las imágenes se procesan secuencialmente, una por Server Action. Los intentos usan identificadores estables y huellas SHA-256 para que un reintento recupere la misma carga sin sobrescribir otra fotografía. Si existe un resultado parcial, el producto permanece guardado y la interfaz permite reintentar sólo los archivos fallidos.

Para Local y Development se exige un `BLOB_READ_WRITE_TOKEN` del store de desarrollo y se pasa explícitamente al SDK. Preview y Production usan OIDC administrado por Vercel, rechazan la presencia del token estático y pasan explícitamente el Store ID autorizado para impedir fallbacks silenciosos. El SDK resuelve OIDC desde el contexto del request o las variables disponibles; la aplicación no exige ni manipula el token. Las variables y el procedimiento operativo completo están en [`docs/almacenamiento-blob.md`](docs/almacenamiento-blob.md).

Antes de subir, recuperar o borrar archivos se valida la identidad activa. El borrado físico sólo admite URLs HTTPS cuyo hostname exacto corresponda al store autorizado. Una referencia heredada de otro Blob store puede quitarse de PostgreSQL desde una acción administrativa, pero su archivo remoto no se envía a `del()`; las compensaciones por fallos de persistencia también quedan limitadas al store activo. Esta regla permite usar una rama de datos copiada de producción sin que desarrollo borre imágenes del almacenamiento original.

No se agregaron cambios al schema Prisma ni migraciones en esta fase: el modelo `ImagenProducto` y el índice único parcial necesario ya formaban parte del modelo inicial.

## Gestión de precios

La ruta protegida `/admin/precios` centraliza el acceso a la edición individual y permite aplicar aumentos o disminuciones porcentuales a todos los productos, una categoría, una temática o una selección manual. Los productos ocultos se excluyen por defecto y sólo se modifican si el administrador lo indica expresamente.

La actualización masiva modifica el precio base y los precios específicos de las variantes incluidas. Las variantes sin precio propio continúan heredando el precio base. El porcentaje admite punto o coma y hasta dos decimales, entre `-100 %` y `10.000 %`, excluyendo `0 %`.

Los cálculos se realizan con centavos enteros y centésimas de punto porcentual. El resultado se redondea al centavo más cercano y, ante un empate exacto, hacia arriba. Antes de persistir se muestra un preview completo; al confirmar, Prisma vuelve a comprobar el estado y los precios y aplica todos los cambios dentro de una transacción serializable. No se agregaron cambios al schema Prisma ni migraciones en esta fase.

## Configuración del comercio

La ruta protegida `/admin/configuracion` administra el registro único de la tienda en cuatro formularios independientes: identidad y portada, contacto y redes, ubicación y horarios, e información institucional. Todos los campos son opcionales y cada sección puede guardarse sin completar ni sobrescribir las demás.

El primer guardado crea la configuración con `id = 1`; los siguientes actualizan sólo los campos de la sección mediante `upsert`. Los valores vacíos se persisten como `NULL`; WhatsApp se normaliza a dígitos internacionales y las URLs presentes se validan antes de persistir. La Home consume cada dato de forma independiente y omite enlaces o secciones sin contenido; el carrito mantiene su consulta mínima del número de WhatsApp. La migración versionada `20261116000000_configuracion_tienda_campos_opcionales` elimina únicamente los `NOT NULL` de estos diez campos y debe aplicarse antes de usar el nuevo formulario contra una base compartida.

## Home pública

La portada definitiva mantiene el catálogo, su búsqueda, filtros y paginación, y agrega una navegación editorial basada exclusivamente en datos administrados. El hero utiliza la identidad configurada; las categorías y temáticas visibles respetan el orden administrativo, muestran su imagen cuando existe y enlazan a los filtros públicos ya implementados.

La composición mobile-first usa un Hero compacto y prioriza destacados y catálogo antes de la navegación por categorías y temáticas. Las cuadrículas muestran dos productos por fila en móvil y escalan a tres o cuatro según el ancho disponible.

La sección de destacados consulta hasta cuatro productos marcados como tales y publicados. Reutiliza las mismas tarjetas, precios y reglas de selección de imagen que el catálogo. La trayectoria, dirección, Maps, horarios, contacto, Instagram y WhatsApp proceden de `ConfiguracionTienda`; los enlaces externos se abren de forma segura y el acceso general a WhatsApp no crea un carrito ni un mensaje ficticio.

Si faltan datos de configuración, la Home conserva los demás datos válidos y omite enlaces o secciones vacías sin incorporar contenido demo. Los destacados, categorías, temáticas e imágenes mantienen sus estados vacíos o reemplazos visuales explícitos. La implementación se mantiene server-side salvo por el carrito ya existente y limita la consulta inicial a cuatro destacados.

## Catálogo público

La portada consulta Prisma exclusivamente del lado servidor y muestra las categorías y temáticas con `estaVisible = true`. Los productos públicos son los que están persistidos como `ACTIVO` o `SIN_STOCK`; ambos se presentan simplemente como publicados y `OCULTO` no se expone. No se muestran estados ni controles de stock.

El listado usa paginación de 12 productos, respeta el orden administrativo y muestra los precios reales. Para cada producto se selecciona una sola imagen en la consulta, priorizando la principal y luego el orden configurado; se conserva su texto alternativo y se muestra un reemplazo neutro cuando no existe imagen. Los estados sin datos y los errores de lectura tienen feedback propio. No se agregaron cambios al schema Prisma ni migraciones en esta fase.

La búsqueda pública consulta nombre y descripción del producto, nombre de categoría y nombre de temática. Puede combinarse por intersección con filtros de categoría y temática. Los parámetros `buscar`, `categoria`, `tematica` y `pagina` conservan el estado en la URL; `banda` se acepta como alias de compatibilidad. No existe filtro de disponibilidad.

En móvil, búsqueda y filtros se agrupan en un panel desplegable accesible. El resumen y los criterios activos permanecen visibles, y búsqueda, categoría o temática pueden retirarse individualmente sin perder los demás filtros.

## Detalle público de producto

La ruta dinámica `/productos/[slug]` consulta exclusivamente productos publicados. Un slug inválido, inexistente o perteneciente a un producto `OCULTO` responde con la página 404 pública sin revelar datos administrativos.

El detalle muestra una imagen principal con miniaturas seleccionables, descripción, precio base, categoría, temática y talles ordenados. Cada variante usa su precio específico o hereda el precio base. Agregar al carrito es la acción principal y la consulta individual por WhatsApp permanece como alternativa. No se muestran ni aplican decisiones de stock o disponibilidad.

## Carrito de consulta

La ruta `/carrito` permite revisar la selección, modificar cantidades mediante un stepper accesible, eliminar combinaciones y vaciar el carrito con confirmación. El resumen calcula subtotales y total exclusivamente como referencia; en móvil, el total y la consulta por WhatsApp permanecen visibles en una barra inferior compatible con safe-area. Cuando un producto tiene talles debe seleccionarse uno; no se aplican bloqueos de stock.

El carrito se mantiene en React y persiste temporalmente en `localStorage` mediante una estructura versionada y validada. Antes de habilitar WhatsApp se reconcilia con PostgreSQL: actualiza nombres y precios y quita selecciones cuyo producto o talle haya sido eliminado.

El precio guardado es una instantánea informativa, no una fuente autoritativa ni una orden. El mensaje conserva la aclaración de que precios y disponibilidad se confirman con el comercio. No se crean pedidos, reservas ni checkout.

## Consulta por WhatsApp

Desde `/carrito`, una acción explícita genera un mensaje con cada producto, su variante cuando existe, cantidad, precio unitario y subtotal de referencia, seguido del total informativo. El texto aclara que precios y disponibilidad deben confirmarse con el comercio.

El carrito y el detalle consultan del lado servidor únicamente `numeroWhatsapp` del registro único de configuración, lo normalizan y validan antes de entregarlo al flujo público. Si el registro falta o el número es inválido, no se construye un enlace y se muestra un estado seguro. La URL oficial `wa.me` codifica el mensaje una sola vez y se abre en una pestaña nueva con protecciones de contexto; abrirla no vacía ni modifica la selección local.

## QA

La revisión automatizada se ejecuta con lint, TypeScript, Vitest, build de producción, Prettier y `git diff --check`. Prisma valida el esquema actual. La lista de recorridos que requieren navegador, datos e integraciones reales está en [`docs/qa-manual.md`](docs/qa-manual.md); sus casillas no representan pruebas ejecutadas.

El parche de Next.js y las actualizaciones transitivas compatibles eliminaron la vulnerabilidad crítica y las alertas runtime detectadas en `next`, `sharp` y `source-map-js`. `npm audit` aún informa alertas altas en cadenas de ESLint y Prisma CLI. Sus correcciones automáticas implican downgrades mayores incompatibles, por lo que quedan documentadas como bloqueo para evaluar cuando los mantenedores publiquen una ruta compatible; no se usó `--force`.

## Comandos

```bash
npm run dev          # servidor de desarrollo
npm run build        # build de produccion
npm run start        # ejecutar el build de produccion
npm run lint         # validar ESLint
npm run typecheck    # validar TypeScript sin emitir archivos
npm run format       # aplicar Prettier
npm run format:check # comprobar formato sin modificar archivos
npm test             # ejecutar tests unitarios con Vitest
npm run db:generate       # generar Prisma Client
npm run db:validate       # validar prisma/schema.prisma
npm run db:migrate        # crear/aplicar una migración de desarrollo
npm run db:migrate:deploy # aplicar migraciones pendientes en deploy
npm run db:studio         # abrir Prisma Studio
npm run admin:crear       # crear un administrador con variables temporales
```

## Primer administrador

No existe registro público ni seed. Para crear un administrador, definir temporalmente `ADMIN_CORREO`, `ADMIN_CONTRASENA` y, opcionalmente, `ADMIN_NOMBRE`, ejecutar `npm run admin:crear` y limpiar esas variables de la terminal. La contraseña debe tener al menos 12 caracteres y nunca se persiste sin hashear.

El flujo completo de autenticación y los ejemplos de consola están documentados en [`docs/autenticacion.md`](docs/autenticacion.md).

## Estructura inicial

```text
src/
|-- app/         # rutas, layouts y estilos globales del App Router
|-- components/  # componentes reutilizables y sin lógica de negocio
|-- data/        # contratos y acceso a datos
|-- domain/      # tipos y reglas de dominio puras
|-- features/    # modulos funcionales organizados por capacidad
`-- lib/         # utilidades técnicas compartidas y cliente Prisma
```

El cliente Prisma vive en `src/lib/prisma.ts`; los tipos propios del negocio permanecen en `src/domain`. El esquema, las relaciones y el flujo con Neon están documentados en [`docs/base-de-datos.md`](docs/base-de-datos.md).
