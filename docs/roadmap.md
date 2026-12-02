# Roadmap — Alcohol Rockería

## Objetivo

Construir una primera versión comercialmente presentable, funcional y mantenible sin intentar resolver un e-commerce completo desde el inicio.

---

# Fase 0 — Inicialización

## Objetivos

- Crear repo.
- Inicializar Next.js.
- TypeScript estricto.
- Tailwind.
- ESLint.
- Prettier.
- Configurar estructura base.
- Agregar documentación.
- Preparar variables de entorno.

## Entregables

- proyecto ejecutando localmente;
- `AGENTS.md`;
- `docs/spec.md`;
- `docs/roadmap.md`;
- README básico;
- `.env.example`;
- lint funcionando;
- typecheck funcionando.

---

# Fase 1 — Sistema visual base

## Objetivos

Crear la identidad visual inicial.

## Entregables

- tokens de diseño;
- colores;
- tipografías;
- botones;
- inputs;
- cards;
- layout mobile;
- header;
- footer;
- contenedores;
- estados loading/error/empty.

## Validación

Revisar primero a ~390 px.

---

# Fase 2 — Prisma, PostgreSQL y modelo de datos

## Objetivos

Crear la persistencia inicial con Prisma ORM y PostgreSQL alojado en Neon.

## Tablas

- categorias
- bandas
- productos
- imagenes_producto
- variantes_producto
- configuracion_tienda
- administradores

## Entregables

- configuración Prisma;
- conexión preparada para Neon;
- migraciones SQL versionadas;
- constraints y relaciones;
- tipos generados;
- cliente Prisma reutilizable del lado servidor;
- documentación de desarrollo y despliegue.

---

# Fase 3 — Autenticación administrativa

## Entregables

- Auth.js con credenciales;
- contraseñas hasheadas;
- aprovisionamiento inicial por consola, sin registro público;
- login y logout;
- sesión segura;
- ruta `/admin` protegida;
- bloqueo de administradores inactivos;
- dashboard inicial sin CRUD.

---

# Fase 4 — Base visual del panel administrativo

## Entregables

- layout del panel;
- navegación administrativa mobile-first;
- estados de carga, error y vacío;
- patrones para formularios, tablas y confirmaciones;
- dashboard preparado para los módulos reales.

---

# Fase 5 — CRUD Categorías ✅

**Estado:** completada.

## Entregables

- listado;
- crear;
- editar;
- eliminar;
- ocultar/mostrar;
- ordenar;
- validaciones;
- prevención de borrado inválido.

---

# Fase 6 — CRUD Bandas ✅

**Estado:** completada.

## Entregables

- listado;
- crear;
- editar;
- eliminar;
- ocultar/mostrar;
- ordenar.

---

# Fase 7 — CRUD Productos ✅

**Estado:** completada.

## Entregables

- listar;
- crear;
- editar;
- eliminar;
- estado;
- destacado;
- categoría;
- banda;
- precio;
- descripción;
- slug;
- relaciones con categoría y banda.

---

# Fase 8 — CRUD Variantes ✅

**Estado:** completada.

## Entregables

- listado por producto;
- crear;
- editar;
- eliminar;
- nombre;
- precio opcional;
- orden y precio específico;
- orden.

---

# Fase 9 — Gestión de imágenes ✅

**Estado:** completada.

## Entregables

- upload;
- preview;
- eliminación;
- principal;
- orden;
- alt text;
- optimización.

Proveedor definido: Vercel Blob público, integrado del lado servidor. Se validan JPEG, PNG, WebP y AVIF de hasta 4 MB; la primera imagen se define como principal automáticamente y PostgreSQL garantiza una sola principal por producto mediante el índice parcial existente.

---

# Fase 10 — Gestión de precios ✅

**Estado:** completada.

## Objetivos

Resolver uno de los principales casos administrativos.

## Entregables

- edición individual;
- actualización masiva;
- porcentaje decimal;
- filtros de alcance;
- preview;
- confirmación;
- cálculo testeado.

La actualización masiva permite aumentos y disminuciones con hasta dos decimales, aplica a todos los productos, categoría, temática o selección manual y excluye productos ocultos salvo inclusión explícita. El preview incluye precios base y precios específicos de variantes. Los cálculos usan centavos enteros, redondeo al centavo más cercano con empates hacia arriba y persistencia atómica mediante una transacción Prisma serializable.

---

# Fase 11 — Configuración del comercio ✅

**Estado:** completada.

## Entregables

CRUD/edición de:

- nombre;
- WhatsApp;
- Instagram;
- dirección;
- Maps;
- horarios;
- hero;
- textos;
- historia.

La administración protegida permite crear y editar el registro único de configuración con los campos definidos en la especificación. Incluye validación de dominio, normalización del número de WhatsApp, validación de URLs y feedback de guardado. Estos datos aún no se conectan al sitio público.

---

# Fase 12 — Catálogo público conectado a datos reales ✅

**Estado:** completada.

## Objetivos

Construir la navegación pública después de validar la carga manual mediante los CRUD administrativos.

## Entregables

- listado de productos reales;
- cards;
- categorías;
- bandas;
- estados;
- paginación o carga apropiada;
- empty states.

La portada consume categorías y temáticas visibles y productos publicados desde PostgreSQL mediante consultas Prisma del lado servidor. El listado está paginado de a 12 elementos, respeta el orden administrativo, utiliza precios reales y selecciona la imagen principal —o la primera según el orden configurado— con su texto alternativo. Los productos ocultos no se exponen y los casos sin datos, sin imagen o con error tienen estados explícitos.

---

# Fase 13 — Búsqueda y filtros ✅

**Estado:** completada.

## Entregables

- búsqueda;
- filtro por categoría;
- filtro por temática;
- estado en URL cuando sea conveniente;
- experiencia mobile clara.

La búsqueda se ejecuta en PostgreSQL sobre nombre y descripción del producto, categoría y temática. Los filtros públicos por categoría y temática se combinan como intersección y respetan visibilidad y publicación. Los criterios normalizados se representan en la URL y `banda` se acepta como alias anterior de `tematica`.

---

# Fase 14 — Detalle de producto ✅

**Estado:** completada.

## Entregables

- galería;
- descripción;
- precio;
- temática;
- categoría;
- variantes;
- selector de cantidad;
- botón de carrito;
- botón de consulta individual.

La ruta pública `/productos/[slug]` muestra datos reales mediante una consulta Prisma server-side y excluye productos ocultos. Incluye galería ordenada, estado sin imagen, descripción, precio base, relaciones públicas y talles con precio efectivo propio o heredado. No muestra ni aplica stock o disponibilidad.

---

# Fase 15 — Carrito de consulta ✅

**Estado:** completada.

## Objetivos

Permitir armar un pedido sin cobrar.

## Entregables

- agregar al carrito;
- respetar la variante seleccionada;
- modificar cantidades;
- eliminar;
- vaciar;
- persistencia local;
- total informativo.

## Fuera de alcance

- cobro;
- Mercado Pago;
- reserva de stock;
- orden confirmada.

El carrito usa estado React y persistencia local versionada, validada y segura ante datos corruptos. Distingue cada combinación producto/variante, permite modificar cantidades y muestra totales informativos. Antes de habilitar WhatsApp reconcilia sus instantáneas con los productos y talles actuales; actualiza cambios y quita referencias eliminadas. No administra stock ni crea pedidos.

---

# Fase 16 — WhatsApp ✅

**Estado:** completada.

## Entregables

- mensaje estructurado;
- productos, variantes, cantidades y subtotales;
- total informativo;
- apertura segura de WhatsApp.

El carrito genera mediante reglas puras y testeadas un mensaje legible con productos, variantes opcionales, cantidades, precios unitarios y subtotales de referencia, más el total informativo y la aclaración de confirmación comercial. El número se obtiene del registro único de `ConfiguracionTienda` con una consulta server-side limitada al campo necesario y se valida defensivamente. La acción usa `wa.me`, codifica el mensaje una sola vez, abre una pestaña segura y conserva el carrito; si la selección está vacía o la configuración falta o es inválida, no genera enlaces rotos. No se modificaron el schema Prisma, las migraciones ni las dependencias.

---

# Fase 17 — Home final ✅

**Estado:** completada.

## Entregables

- hero;
- categorías;
- temáticas;
- destacados;
- trayectoria;
- ubicación;
- redes;
- WhatsApp.

La Home definitiva conserva el catálogo real con búsqueda, filtros y paginación, y suma una portada editorial construida con datos administrados. Las categorías y temáticas visibles respetan el orden administrativo y enlazan a filtros públicos. Se consultan como máximo cuatro productos destacados publicados, sin mostrar estados de stock.

---

# Fase 18 — QA y optimización

## Estado

Pendiente de cierre general. El bloque de infraestructura, aislamiento de entornos y
seguridad del almacenamiento quedó cerrado el 2 de diciembre de 2026. La integración
con `main`, la validación de Production y los recorridos generales todavía pendientes
se mantienen abiertos en [`qa-manual.md`](qa-manual.md).

Durante esta fase se aprobó una entrega adicional para simplificar la carga de productos. No implica el cierre de la fase ni el inicio del deploy.

También se aprobó la corrección de `ConfiguracionTienda`: los diez campos de contenido pasan a ser opcionales, se guardan por secciones independientes y el consumo público admite configuraciones parciales. La migración queda versionada pero no se aplica contra Neon en esta entrega.

## Ajuste aprobado de carga de productos

- seleccionar o crear categoría desde el formulario de producto;
- seleccionar o crear una temática opcional desde el mismo formulario;
- presentar `Banda` como “Temática” sin renombrar la tabla ni la relación física;
- mantener las páginas de categorías y temáticas como listados y espacios de mantenimiento avanzado;
- integrar talles opcionales mediante `VarianteProducto`, preservando IDs, SKU y precios específicos;
- guardar producto, clasificaciones y talles de forma atómica;
- administrar únicamente Publicado/Oculto;
- retirar filtros, badges y bloqueos de stock o disponibilidad;
- conservar `SIN_STOCK` y `esta_disponible` como datos históricos sin limpieza destructiva;
- reconciliar el carrito persistido con productos y variantes actuales antes de generar WhatsApp;
- conservar en WhatsApp la aclaración de que precio y disponibilidad se confirman con el comercio;
- actualizar pruebas y documentación sin marcar la Fase 18 como completada.

No se ejecutan migraciones ni modificaciones directas sobre Neon. Una limpieza futura de estados históricos requiere primero auditar los registros `SIN_STOCK` y una decisión explícita sobre su publicación.

## Corrección aprobada de configuración del comercio

- conservar el singleton con `id = 1`;
- permitir `NULL` en nombre, portada, WhatsApp, Instagram, ubicación, horarios y textos institucionales;
- convertir campos vacíos en `NULL` y validar estrictamente los valores presentes;
- guardar cuatro secciones independientes sin sobrescribir datos ajenos;
- confirmar cada guardado dentro de su formulario sin recargar ni perder cambios pendientes;
- omitir en la Home enlaces y secciones sin contenido, conservando los demás campos válidos;
- mantener la consulta pública de WhatsApp independiente;
- versionar la migración que elimina los `NOT NULL`, sin ejecutarla sobre Neon;
- mantener la Fase 18 pendiente de cierre.

## Rediseño UX/UI — Entrega 1

- establecer una escala administrativa más compacta de tipografía y espaciado;
- agrupar la navegación en Resumen, Catálogo, Gestión y Tienda;
- mantener Imágenes y Talles fuera del menú principal, accesibles desde Productos;
- usar un drawer accesible en móvil y conservar controles táctiles de al menos 44 px;
- orientar el dashboard a Nuevo producto, Gestionar catálogo y Ver sitio público;
- compactar el login y los formularios administrativos sin alterar su lógica;
- conservar las variantes predeterminadas de los controles compartidos para evitar regresiones públicas;
- mantener abiertas las siguientes entregas del rediseño y la Fase 18.

## Rediseño UX/UI — Entrega 2

- compactar el listado administrativo de productos en móvil y escritorio;
- mostrar una miniatura por producto sin alterar la gestión de imágenes;
- priorizar nombre, categoría, temática, precio y estado;
- mantener Editar, Imágenes y Talles como accesos directos y agrupar las acciones secundarias;
- ordenar el formulario en Información principal, Talles e Información adicional;
- conservar montados los campos plegados y abrirlos cuando contengan errores;
- preservar IDs, SKU, precios específicos y confirmaciones de eliminación de talles;
- mantener las siguientes entregas del rediseño y la Fase 18 abiertas.

## Rediseño UX/UI — Entrega 3

- seleccionar varias fotografías desde la creación o edición del producto;
- mostrar previews locales y exigir texto alternativo por archivo;
- guardar primero producto y talles mediante la transacción existente;
- subir cada fotografía en una Server Action independiente de hasta 4 MB;
- informar progreso, fallos parciales y reintentos sin duplicar el producto;
- usar IDs estables y huellas SHA-256 para recuperar respuestas perdidas sin sobrescribir archivos distintos;
- compensar el Blob cuando falle la persistencia de su relación en PostgreSQL;
- mostrar en edición una galería compacta para eliminar y definir la principal;
- conservar la pantalla avanzada de imágenes como herramienta secundaria;
- mantener las siguientes entregas del rediseño y la Fase 18 abiertas.

## Rediseño UX/UI — Entrega 4

- compactar la preparación y el preview de actualizaciones masivas de precios;
- mostrar el total de productos marcados en la selección manual;
- diferenciar visualmente precios actuales y propuestos en tarjetas móviles y tabla;
- conservar alcance, cálculos, validaciones, advertencias y confirmación atómica;
- compactar la edición individual sin perder accesos a producto y variantes;
- mantener los cuatro formularios independientes de configuración;
- señalar que sus campos son opcionales y conservar feedback por sección;
- reutilizar controles compactos con objetivos táctiles accesibles;
- mantener abiertas las siguientes entregas del rediseño y la Fase 18.

## Rediseño UX/UI — Entrega 5

- reducir la altura del Hero y priorizar su acceso al catálogo;
- ubicar productos destacados y catálogo antes de la navegación editorial;
- usar cuadrículas compactas de dos, tres y cuatro columnas según el ancho;
- priorizar fotografía, nombre, precio y temática en las tarjetas;
- agrupar los filtros en un panel desplegable accesible en móvil;
- permitir quitar búsqueda, categoría o temática de forma individual;
- conservar paginación, parámetros de URL y compatibilidad con `banda`;
- compactar categorías, temáticas, información local, contacto y footer;
- clarificar el acceso al catálogo, carrito y navegación en el encabezado público;
- mantener la Entrega 6 y la Fase 18 abiertas.

## Rediseño UX/UI — Entrega 6

- convertir la galería del detalle en una imagen principal con miniaturas seleccionables;
- compactar nombre, temática, precio, descripción y talles;
- priorizar Agregar al carrito y mantener WhatsApp como alternativa;
- reemplazar los controles extensos de cantidad por un stepper accesible;
- compactar tarjetas, subtotales y resumen del carrito;
- mantener total y WhatsApp en una barra móvil con soporte de safe-area;
- conservar persistencia, reconciliación y formato del mensaje sin cambios;
- ampliar el checklist final de QA manual sin marcar recorridos no ejecutados;
- mantener la Fase 18 abierta hasta completar la revisión manual.

## Aislamiento preventivo de Vercel Blob

- separar los Blob stores de desarrollo y producción y declarar una identidad esperada por entorno;
- usar token estático explícito sólo en Local/Development y OIDC exclusivamente en Preview/Production, sin fallback silencioso;
- declarar `BLOB_PRODUCTION_STORE_ID` y bloquear el store productivo fuera de Production;
- exigir el store productivo en Production y coincidencia exacta entre identidad esperada y activa;
- validar protocolo, hostname exacto y pathname antes de cualquier eliminación física;
- permitir que una acción administrativa quite referencias heredadas de PostgreSQL sin borrar archivos del almacenamiento de origen;
- aplicar la misma barrera a eliminaciones individuales, productos con imágenes mixtas, compensaciones y recuperación idempotente;
- conservar intactas las referencias heredadas existentes hasta una acción administrativa explícita;
- compartir con Neon una detección mínima de contexto sin alterar Prisma CLI ni su modo offline;
- conservar la Fase 18 abierta hasta integrar y validar Production.

## Aislamiento preventivo de Neon

- validar centralmente `DATABASE_URL` y `DIRECT_URL` antes de construir clientes o ejecutar operaciones conectadas de Prisma;
- exigir endpoint, región, proveedor, modalidad pooler/directa, base, puerto y TLS coherentes;
- rechazar parámetros duplicados o capaces de reinterpretar el destino efectivo;
- bloquear el endpoint productivo desde Local, Development y Preview, y exigirlo en Production;
- mantener `generate`, `validate`, `npm install` y `npm ci` disponibles sin datasource en clones limpios;
- proteger runtime, migraciones, Prisma Studio y aprovisionamiento administrativo sin incorporar bypass productivos;
- conservar el aislamiento real mediante credenciales y permisos separados, dado que las variables preventivas son configurables;
- conservar la Fase 18 abierta hasta integrar y validar Production.

## Materialización segura de imágenes heredadas

- clasificar por separado referencias del store activo, Production, otros stores y
  URLs inválidas;
- impedir que la recuperación idempotente acepte una URL de otro hostname;
- advertir antes de desvincular referencias heredadas en operaciones destructivas;
- disponer de una herramienta de consola con dry-run de sólo lectura por defecto;
- copiar mediante HTTPS público sin credenciales productivas, validando timeout,
  tamaño, firma binaria y SHA-256;
- usar pathnames deterministas, sin sobrescritura, y actualización condicional
  atómica exclusivamente en Neon Development;
- informar posibles archivos huérfanos sin eliminarlos automáticamente;
- exigir materialización y auditoría al crear futuras ramas Neon desde Production;
- mantener la herramienta disponible para auditar futuras ramas Neon creadas desde
  Production.

## Refuerzo de operaciones destructivas

- limitar eliminaciones a los prefijos ordinario y materializado del producto
  exacto;
- conservar archivos que sigan referenciados y bloquear rutas manipuladas, de
  otros productos o de otros stores;
- exigir confirmación server-side exacta además del diálogo y del administrador
  activo;
- mantener el orden PostgreSQL → Blob e informar fallos parciales sin limpieza
  destructiva automática;
- auditar con paginación posibles huérfanos ordinarios y materializados de al menos
  siete días, exclusivamente en Development y en modo de sólo lectura;
- validar manualmente cascadas y borrados con los dos productos de aislamiento antes
  de cerrar la Fase 18.

## Cierre del bloque de infraestructura y aislamiento

**Estado:** cerrado el 2 de diciembre de 2026. La Fase 18 general continúa abierta.

- commit validado:
  `3795e84ad7afeff56995f30e927138b8ac65474e`;
- 247 pruebas automatizadas aprobadas, junto con lint, typecheck, build, formato,
  validación Prisma y `git diff --check`;
- QA manual desde localhost y desde Vercel Preview aprobado;
- materialización idempotente de las imágenes heredadas aprobada;
- eliminación individual de imagen y eliminación integral de producto aprobadas;
- cascadas efectivas de PostgreSQL verificadas para imágenes y variantes;
- auditoría final de sólo lectura aprobada;
- estado final de Development: dos productos, cinco variantes y dos referencias de
  imágenes, todas pertenecientes al Blob Development;
- ausencia de los productos, variantes, imágenes y prefijos Blob utilizados para las
  pruebas de aislamiento;
- ausencia de referencias productivas, externas, inválidas, rotas o sin archivo;
- ausencia de objetos huérfanos dentro de `productos/` y
  `migraciones/imagenes-heredadas/v1/`, incluso sin aplicar el umbral conservador de
  siete días;
- conservación íntegra de Remera Distorpower, Remera Jimmy Hendrix y sus dos imágenes
  materializadas.

La evidencia directa comprende las consultas de sólo lectura a Neon Development y
Blob Development, los dry-runs, los inventarios finales, las cascadas observadas y
los recorridos manuales Local y Preview. La configuración de Vercel aportó evidencia
de rama, commit, entorno Preview y ausencia de dominio productivo. La revisión del
código confirmó que Preview selecciona OIDC, prohíbe `BLOB_READ_WRITE_TOKEN` y no
implementa fallback estático. El uso efectivo de la credencial OIDC se infiere además
del éxito de las operaciones Preview sobre Development sin afectar Production; no se
inspeccionó directamente el token efímero ni el contexto interno del runtime de
Vercel.

Limitaciones residuales:

- falta integrar el acumulado de Preview en `main`;
- falta validar identidad, variables, schema y comportamiento de sólo lectura en
  Production;
- la migración versionada de campos opcionales de `configuracion_tienda` no fue
  ejecutada y debe coordinarse antes de desplegar código que dependa de ese schema;
- el deployment productivo involuntario asociado a `96174ef` no debe asumirse
  equivalente a `main` ni utilizarse como baseline de integración;
- las advertencias del instalador observadas en Vercel deben quedar clasificadas antes
  de autorizar Production;
- siguen pendientes los recorridos generales de responsive, accesibilidad,
  rendimiento y errores que permanecen sin marcar en el checklist.

`npm audit` ya no informa vulnerabilidades críticas ni alertas en las dependencias runtime corregibles detectadas. Mantiene alertas altas transitivas en ESLint y Prisma CLI para las que actualmente propone downgrades mayores incompatibles; no se aplicó `--force`. Deben reevaluarse antes del deploy cuando exista una actualización compatible de sus mantenedores.

## Revisiones

- mobile;
- tablet;
- desktop;
- formularios;
- errores;
- empty states;
- links;
- WhatsApp;
- filtros;
- CRUD;
- permisos;
- imágenes;
- performance;
- accesibilidad.

---

# Fase 19 — Deploy

## Entregables

- proyecto en Vercel;
- variables de entorno;
- PostgreSQL/Neon producción;
- dominio;
- HTTPS;
- pruebas finales.

---

# Fuera de alcance actual

No implementar:

- Mercado Pago;
- pago online;
- checkout financiero;
- facturación;
- logística automática;
- multi-sucursal.

---

# Fases futuras

## Futura A — Stock real

- stock por producto;
- stock por variante;
- bloqueo por falta de stock.

## Futura B — Pedidos persistidos

- order;
- order_item;
- historial;
- estados.

## Futura C — Mercado Pago

Solo si el cliente lo solicita.

## Futura D — Envíos

- zonas;
- costos;
- retiro en local;
- transportistas.

---

# Regla de avance

No iniciar una fase si la anterior deja:

- TypeScript roto;
- lint roto;
- tests fallando;
- diseño mobile roto;
- modelo inconsistente;
- CRUD incompleto;
- deuda crítica no documentada.
