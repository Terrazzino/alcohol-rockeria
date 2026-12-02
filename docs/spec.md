# Especificación de Producto — Alcohol Rockería

## 1. Visión del producto

Alcohol Rockería necesita una presencia web profesional y mobile-first que permita exhibir su catálogo, organizar productos por categoría y temática, facilitar consultas y reducir la dependencia de la visita física al local para conocer mercadería.

La primera versión no será un e-commerce con cobro online.

Será una plataforma de catálogo administrable con:

- navegación pública;
- búsqueda y filtros;
- detalle de productos;
- carrito de consulta;
- envío del carrito por WhatsApp;
- panel administrativo;
- gestión de precios;
- CRUD de las principales entidades.

La arquitectura debe permitir una evolución futura a e-commerce, pero **Mercado Pago queda fuera del alcance actual**.

---

## 2. Objetivos

### Objetivo principal

Permitir que cualquier persona pueda conocer los productos de Alcohol Rockería desde el celular y realizar una consulta organizada por WhatsApp.

### Objetivos secundarios

- Dar visibilidad al catálogo sin necesidad de visitar el local.
- Facilitar la gestión diaria de productos.
- Permitir actualizaciones de precio masivas.
- Organizar la oferta por categorías y temáticas (bandas, equipos de fútbol u otros temas).
- Reforzar la identidad histórica y rockera del negocio.
- Dejar una base sólida para futuras funciones de venta online.

---

## 3. Usuarios

### 3.1 Visitante

Puede:

- navegar la home;
- ver productos;
- filtrar;
- buscar;
- entrar al detalle;
- agregar al carrito;
- modificar carrito;
- enviar consulta por WhatsApp;
- acceder a Instagram;
- ver dirección y datos del local.

### 3.2 Administrador

Puede:

- iniciar sesión;
- gestionar productos;
- gestionar categorías;
- gestionar temáticas;
- gestionar variantes;
- gestionar imágenes;
- modificar precios;
- aplicar aumentos porcentuales;
- gestionar destacados;
- modificar configuración del negocio.

---

## 4. Alcance del MVP

Incluido:

- Home
- Catálogo
- Buscador
- Filtro por categoría
- Filtro por temática
- Detalle de producto
- Variantes
- Carrito
- Consulta del carrito por WhatsApp
- Panel administrador
- CRUD de productos
- CRUD de categorías
- mantenimiento avanzado de temáticas
- CRUD de variantes cuando corresponda
- CRUD de imágenes de producto
- Gestión de precio
- Actualización masiva porcentual
- Estados de producto
- Productos destacados
- Configuración del comercio
- Mobile-first

No incluido:

- Mercado Pago
- cobro con tarjeta
- conciliación de pagos
- facturación electrónica
- logística automática
- cálculo automático de envíos
- integración con correo
- gestión contable
- ERP
- marketplace
- multi-sucursal

---

## 5. Principio CRUD

Todas las entidades administrables deben implementar CRUD cuando la operación tenga sentido.

Entidades mínimas:

| Entidad | Create | Read | Update | Delete |
|---|---:|---:|---:|---:|
| Categoría | Sí | Sí | Sí | Sí |
| Temática | Sí | Sí | Sí | Sí |
| Producto | Sí | Sí | Sí | Sí |
| Variante | Sí | Sí | Sí | Sí |
| Imagen | Sí | Sí | Sí | Sí |
| Configuración | No necesariamente múltiple | Sí | Sí | No necesariamente |
| Admin | Según fase | Sí | Según permisos | Según permisos |

Las eliminaciones deben ser seguras y evitar inconsistencias.

---

## 6. Modelo conceptual

### Categoria

Campos iniciales:

- id
- nombre
- slug
- descripcion opcional
- url_imagen opcional
- orden
- esta_visible
- creado_en
- actualizado_en

### Temática

La interfaz y el dominio comercial utilizan “Temática”. Para preservar compatibilidad y evitar una migración sin valor funcional, Prisma mantiene internamente el modelo `Banda`, la tabla `bandas` y la relación `banda_id`.

Campos iniciales:

- id
- nombre
- slug
- url_imagen opcional
- descripcion opcional
- orden
- esta_visible
- creado_en
- actualizado_en

### Producto

Campos iniciales:

- id
- nombre
- slug
- descripcion
- precio_base
- categoria_id
- tematica_id opcional en el dominio (`banda_id` físico por compatibilidad)
- estado
- destacado
- orden opcional
- creado_en
- actualizado_en

Estados administrativos:

- PUBLICADO
- OCULTO

La persistencia conserva `ACTIVO`, `SIN_STOCK` y `OCULTO`. `ACTIVO` y el valor histórico `SIN_STOCK` se interpretan como publicados; la interfaz no muestra ni administra stock. Un producto histórico `SIN_STOCK` no se reescribe al editar otros campos.

### ImagenProducto

- id
- producto_id
- ruta_imagen
- texto_alternativo
- orden
- es_principal
- creado_en

### VarianteProducto

Modelo flexible.

Campos iniciales:

- id
- producto_id
- nombre
- sku opcional
- precio_especifico opcional
- esta_disponible histórico, conservado pero fuera de las decisiones comerciales
- orden
- creado_en
- actualizado_en

Ejemplos de `nombre`:

- Talle M
- Talle XL
- Negro / XL
- Estampado premium / L

La implementación puede evolucionar hacia atributos más estructurados si el catálogo lo requiere.

Los talles se administran también como filas opcionales dentro del formulario de producto. Al editar se preservan los IDs, SKU y precios específicos existentes; el guardado actualiza por diferencia y no borra y recrea todas las variantes. Quitar una variante con SKU o precio específico requiere confirmación explícita.

### ConfiguracionTienda

Registro único o configuración equivalente.

Mantiene `id = 1`. Sus diez campos de contenido son opcionales e independientes: una configuración puede contener sólo WhatsApp, sólo el nombre o cualquier combinación válida. Los valores vacíos se normalizan a `NULL`; los valores presentes conservan validaciones de formato y longitud.

La administración se divide en identidad y portada, contacto y redes, ubicación y horarios, e información institucional. Cada sección guarda únicamente sus propios campos para que un formulario desactualizado no sobrescriba cambios de otra sección. La Home y los flujos de WhatsApp consumen cada campo de manera defensiva y no exigen una configuración completa.

Cada sección se presenta como un formulario compacto con su propia confirmación, errores próximos al campo y acción de guardado. La interfaz deja explícito que los campos son opcionales y conserva controles táctiles accesibles sin convertir las cuatro secciones en un único formulario.

Campos:

- nombre_tienda
- titulo_principal
- subtitulo_principal
- numero_whatsapp
- url_instagram
- direccion
- url_maps
- horarios
- texto_historia
- texto_contacto
- actualizado_en

### Administrador

- id
- correo único y normalizado
- hash_contrasena
- nombre opcional
- activo
- creado_en
- actualizado_en

La contraseña original nunca se persiste y no existe registro público.

---

## 7. Reglas de producto

### 7.1 Categorías

- Son dinámicas.
- Se seleccionan o crean habitualmente desde el formulario de producto.
- Sus páginas administrativas mantienen nombre, imagen, descripción, orden y visibilidad.
- Pueden ordenarse.
- Pueden ocultarse.
- Los productos deben referenciar una categoría válida.
- No debe existir lógica específica hardcodeada para “Remeras”.

### 7.2 Temáticas

- Son dinámicas y pueden representar bandas, equipos de fútbol u otros temas.
- Se seleccionan o crean habitualmente desde el formulario de producto.
- Sus páginas administrativas mantienen nombre, imagen, descripción, orden y visibilidad.
- Son uno de los filtros principales.
- Deben permitir ver “todos los productos de Metallica”, “todos los productos de La Renga”, etc.
- Un producto puede no tener temática asociada.

### 7.3 Productos

Cada producto debe permitir:

- título;
- descripción;
- precio;
- categoría;
- temática opcional;
- varias imágenes;
- variantes;
- estado;
- destacado.

### 7.4 Publicación

Un producto publicado:

- aparece públicamente;
- puede agregarse al carrito de consulta;
- no afirma disponibilidad física ni reserva mercadería.

Un producto oculto:

- no aparece públicamente.

### 7.5 Productos destacados

El administrador puede marcar o desmarcar un producto como destacado.

La home puede mostrar una sección “Destacados”.

---

## 8. Precios

### 8.1 Edición individual

El administrador puede editar manualmente el precio de cualquier producto.

### 8.2 Precio por variante

Una variante puede tener:

- el mismo precio base; o
- un precio particular mediante `precio_especifico`.

### 8.3 Actualización masiva

Debe existir una herramienta para aplicar un porcentaje de variación.

Debe aceptar decimales.

Ejemplos:

- 1%
- 1.6%
- 5.8%
- 10%

Debe poder aplicarse a:

- todos los productos;
- una categoría;
- una temática;
- productos seleccionados.

### 8.4 Preview obligatorio

Antes de confirmar:

| Producto | Precio actual | Nuevo precio |
|---|---:|---:|
| Remera Metallica | $25.000 | $26.450 |
| Gorra Motörhead | $20.000 | $21.160 |

El administrador confirma recién luego de revisar.

La interfaz administrativa debe distinguir con claridad el precio actual del propuesto, mostrar el alcance elegido y, para la selección manual, indicar cuántos productos están marcados. En móvil el preview se presenta como tarjetas compactas; en pantallas mayores puede usar una tabla, sin cambiar el cálculo ni la confirmación atómica.

### 8.5 Redondeo

El sistema debe dejar preparada una estrategia de redondeo configurable o desacoplada.

Para el MVP puede definirse una regla simple, documentada y consistente.

---

## 9. Carrito

El carrito forma parte del MVP.

### Funcionalidades

- agregar producto;
- seleccionar variante;
- seleccionar cantidad;
- incrementar cantidad;
- disminuir cantidad;
- eliminar ítem;
- vaciar carrito;
- mostrar subtotal por ítem;
- mostrar total;
- persistir temporalmente en cliente;
- generar consulta por WhatsApp.

### Restricciones

- No cobra.
- No reserva stock.
- No crea una venta confirmada.
- El total es informativo.
- Antes de habilitar WhatsApp, el carrito persistido se reconcilia con los productos y variantes actuales. Actualiza nombres y precios, y quita selecciones cuyo producto o variante ya no exista.

La interfaz utiliza un stepper accesible con entrada numérica directa, controles para aumentar y disminuir, subtotales compactos y eliminación confirmada. En móvil, el total y la consulta por WhatsApp permanecen en una barra inferior que respeta el safe-area sin ocultar el contenido. El aviso sobre precios informativos y disponibilidad a confirmar siempre permanece visible.

---

## 10. WhatsApp

### Caso principal

El usuario arma:

- 1 Remera Metallica — Talle L
- 1 Gorra Motörhead
- 2 Remeras La Renga — Talle XL

Luego toca:

**Consultar por WhatsApp**

### Mensaje esperado

Ejemplo:

Hola! Quiero consultar por estos productos de Alcohol Rockería:

1 x Remera Metallica
Variante: Talle L
Precio: $25.000

1 x Gorra Motörhead
Precio: $18.000

2 x Remera La Renga
Variante: Talle XL
Precio unitario: $26.000
Subtotal: $52.000

Total informativo: $95.000

¿Tienen disponibilidad?

El texto exacto puede mejorarse, pero debe ser legible y útil para el comercio. Siempre debe aclarar que los precios son informativos y que la disponibilidad se confirma con el comercio; “publicado” no significa disponibilidad física.

### Compatibilidad y datos históricos

- No se renombra físicamente `Banda`, `bandas` ni `banda_id` en esta entrega.
- No se eliminan `SIN_STOCK` ni `esta_disponible` del esquema.
- Los productos históricos `SIN_STOCK` conservan su visibilidad pública y su valor persistido hasta que el administrador decida ocultarlos o publicarlos explícitamente.
- Las variantes históricamente marcadas como no disponibles dejan de bloquear el catálogo o el carrito, pero su valor físico se conserva.
- No se ejecuta una conversión masiva de estados sin auditar primero la base real y obtener una decisión explícita.

---

## 11. Búsqueda y filtros

### Búsqueda

Debe buscar por:

- nombre de producto;
- temática;
- categoría;
- texto relevante cuando sea útil.

### Filtros mínimos

- categoría;
- temática;
- destacados opcional.

En móvil, búsqueda, categoría y temática se agrupan en un panel desplegable accesible. El resumen de resultados permanece visible y cada criterio activo puede retirarse por separado sin borrar los demás ni romper los parámetros de URL existentes.

### Orden

Opcional para MVP, recomendado:

- más recientes;
- menor precio;
- mayor precio;
- nombre.

---

## 12. Home

Secciones sugeridas:

1. Hero
2. Categorías
3. Temáticas
4. Productos destacados
5. “36 años junto al Rock”
6. Información del local
7. Contacto
8. Instagram / WhatsApp

El orden definitivo puede ajustarse por UX.

La composición prioriza el acceso al catálogo y los productos destacados inmediatamente después de un Hero compacto. Categorías, temáticas y contenido institucional se conservan con menor altura y siguen omitiéndose o degradándose de forma segura cuando falta configuración.

---

## 13. Catálogo

Mobile-first.

Cada card debe mostrar como mínimo:

- imagen;
- nombre;
- temática cuando exista;
- precio;
- acción de detalle.

La cuadrícula comienza con dos columnas en móviles y escala a tres o cuatro según el ancho disponible. Las fotografías mantienen el protagonismo y las tarjetas reducen espaciado sin ocultar nombre, precio o temática.

Opcional:
- botón rápido de carrito.

---

## 14. Detalle de producto

Debe mostrar:

- galería;
- nombre;
- temática;
- categoría;
- descripción;
- precio;
- variantes;
- selector de cantidad;
- agregar al carrito;
- consultar individualmente por WhatsApp;
- productos relacionados opcionales.

La galería muestra una imagen principal y miniaturas seleccionables con teclado. La jerarquía prioriza fotografía, nombre, temática, precio y talles; agregar al carrito es la acción principal y WhatsApp se mantiene como alternativa de consulta sin modificar el carrito.

---

## 15. Admin

Rutas protegidas.

Secciones mínimas:

- Dashboard
- Productos
- Categorías
- Temáticas
- Precios
- Configuración

### Productos

- listar;
- mostrar una miniatura y priorizar visualmente nombre, categoría, temática, precio y estado;
- crear;
- editar;
- eliminar;
- ocultar;
- publicar u ocultar;
- agregar, editar y quitar talles opcionales dentro del formulario;
- gestionar imágenes;
- gestionar variantes;
- marcar destacado.

El listado mantiene Editar, Imágenes y Talles como accesos directos y agrupa las acciones menos frecuentes. El formulario ordena primero la información principal, luego los talles opcionales y finalmente la información adicional plegable. Plegar una sección no desmonta ni descarta sus valores, y cualquier error de un campo plegado debe volverlo visible.

La creación y edición integran una selección múltiple de fotografías con previews locales, texto alternativo obligatorio y elección de principal. El producto y sus talles se confirman primero en PostgreSQL; después cada archivo se sube en una Server Action independiente para respetar el límite por petición. Los resultados parciales no duplican el producto: cada intento de creación y cada fotografía usan identificadores estables, y una huella del archivo impide sobrescribir otra fotografía al reintentar. La pantalla específica de imágenes permanece disponible para mantenimiento avanzado de textos y orden.

Cada entorno declara explícitamente el Blob store autorizado y el store productivo. Local y Development usan un token estático explícito; Preview y Production usan exclusivamente OIDC administrado por Vercel y bloquean la presencia del token estático. Una eliminación o compensación física sólo puede actuar sobre una URL HTTPS con hostname exacto del store activo; las URLs inválidas o manipuladas se rechazan. Las referencias heredadas de otro store pueden desvincularse de PostgreSQL, pero nunca provocan el borrado del archivo externo.

### Categorías

CRUD completo.

### Categorías y temáticas

Sus listados funcionan principalmente como espacios de consulta y mantenimiento avanzado. La creación habitual ocurre desde el producto, sin impedir la creación manual cuando sea necesaria.

### Precios

- cambio manual;
- cambio masivo porcentual;
- preview;
- confirmación.

---

## 16. Carga inicial de contenido

No se utilizarán seed ni datos demo automáticos. Categorías, temáticas, productos, variantes e imágenes se cargarán manualmente desde el panel administrativo. Las categorías y temáticas pueden crearse atómicamente al guardar un producto.

El primer administrador se crea exclusivamente mediante la herramienta de consola documentada. No existe registro público.

---

## 17. Diseño

### Identidad

- Negro dominante.
- Amarillo/dorado como acento.
- Blanco/gris para soporte.
- Estética rockera, vintage y sobria.
- Uso controlado de texturas.
- Jerarquía clara.
- Tipografía de display para títulos y tipografía legible para cuerpo.

### Mobile-first

Prioridad:

1. 360–430 px
2. 768 px
3. 1024 px+
4. desktop amplio

La experiencia móvil es la referencia principal.

---

## 18. Seguridad

- Auth.js con credenciales para autenticación administrativa.
- Rutas admin protegidas.
- Validaciones del lado servidor donde corresponda.
- Acceso a PostgreSQL exclusivamente desde el servidor mediante Prisma.
- Validar antes de cada cliente que las conexiones pooler y directa correspondan al mismo endpoint Neon y a la base autorizada.
- Bloquear preventivamente el endpoint declarado como productivo desde Local, Development y Preview.
- No exponer claves privadas.
- No confiar en roles enviados por el cliente.
- No almacenar contraseñas en texto plano.
- Hashear contraseñas con bcrypt antes de persistirlas.
- Bloquear el acceso de administradores inactivos.

La identidad esperada y el endpoint productivo son configuración del entorno, por lo que esta validación previene errores accidentales pero no reemplaza el aislamiento mediante credenciales independientes y permisos de Neon. Prisma CLI, migraciones, Studio y herramientas administrativas deben aplicar la misma validación que el runtime. Las operaciones offline de generación y validación de esquema pueden ejecutarse sin datasource en un clon limpio.

---

## 19. Rendimiento

- Optimización de imágenes.
- Lazy loading donde corresponda.
- Evitar efectos costosos.
- Buen rendimiento en redes móviles.
- No bloquear la carga con recursos secundarios.

---

## 20. Criterios de aceptación del MVP

El MVP se considera funcional si:

1. Un visitante puede navegar desde celular sin errores visuales importantes.
2. Puede filtrar por categoría.
3. Puede filtrar por temática.
4. Puede buscar productos.
5. Puede entrar al detalle.
6. Puede seleccionar variante.
7. Puede agregar al carrito.
8. Puede modificar cantidades.
9. Puede enviar el carrito por WhatsApp.
10. Un admin puede iniciar sesión.
11. Puede crear, leer, modificar y eliminar productos.
12. Puede crear, leer, modificar y eliminar categorías.
13. Puede crear o reutilizar categorías y temáticas desde el producto y mantenerlas desde sus listados.
14. Puede gestionar imágenes.
15. Puede modificar precios manualmente.
16. Puede aplicar actualización masiva porcentual.
17. Puede ver preview antes de confirmar.
18. Puede publicar u ocultar productos sin administrar stock.
19. Puede marcar destacados.
20. Puede editar la configuración principal del comercio.
21. Los datos comerciales pueden cargarse manualmente desde el panel.
22. No existe integración con Mercado Pago.

---

## 21. Evolución futura

Posibles fases futuras:

- stock real por variante;
- reserva de stock;
- pedidos persistidos;
- cuenta de cliente;
- historial;
- Mercado Pago;
- medios de envío;
- promociones;
- cupones;
- analytics;
- SEO más avanzado;
- panel de métricas;
- notificaciones;
- venta online completa.

Estas funciones no deben condicionar excesivamente el MVP.
