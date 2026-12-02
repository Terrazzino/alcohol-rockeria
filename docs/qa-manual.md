# Checklist final de QA manual — Fase 18

Esta lista complementa las verificaciones automáticas de la Fase 18. Las casillas se
marcan únicamente cuando existe evidencia del recorrido correspondiente. El bloque de
infraestructura, aislamiento y seguridad del almacenamiento quedó cerrado el 2 de
diciembre de 2026; la Fase 18 general continúa abierta hasta integrar y validar
Production y completar los recorridos restantes.

## Registro de cierre de infraestructura y aislamiento

- Commit validado: `3795e84ad7afeff56995f30e927138b8ac65474e`.
- Fecha de validación: 2 de diciembre de 2026.
- Validación automatizada: 247 tests aprobados.
- QA manual localhost: aprobado.
- QA manual Vercel Preview: aprobado sobre el commit validado.
- Materialización de imágenes heredadas: aprobada e idempotente.
- Eliminación individual e integral: aprobadas.
- Cascadas PostgreSQL de imágenes y variantes: verificadas.
- Auditoría final de sólo lectura: aprobada.
- Estado final Development: dos productos, cinco variantes y dos imágenes.
- Productos de aislamiento, referencias incorrectas y archivos huérfanos en los
  prefijos auditados: ninguno.

OIDC cuenta con evidencia de configuración, revisión del código sin fallback estático
y evidencia operativa del deployment Preview. La credencial efímera efectiva del
runtime no fue inspeccionada directamente: su utilización se considera una inferencia
fundada en esas evidencias y en que la operación Preview afectó exclusivamente los
recursos Development.

## Matriz responsive y accesibilidad

- [ ] Recorrer Home, catálogo, detalle, carrito, login y cada sección administrativa a 360, 390 y 430 px.
- [ ] Repetir los recorridos a 768 px y 1280 px; comprobar que no haya overflow, solapamientos ni controles inaccesibles.
- [ ] Completar los recorridos principales sólo con teclado; revisar foco visible, orden de tabulación, Escape en diálogos y retorno de foco.
- [ ] Comprobar labels, mensajes anunciados, contraste y textos alternativos con lector de pantalla.

## Panel administrativo

- [ ] Iniciar y cerrar sesión; comprobar rechazo de credenciales inválidas y de un administrador desactivado.
- [ ] Crear o reutilizar categorías y temáticas desde producto; mantener nombre, imagen, descripción, orden y visibilidad desde sus listados.
- [ ] Crear, editar, publicar/ocultar, destacar y eliminar productos; verificar categoría obligatoria y temática opcional.
- [ ] Agregar, editar y quitar talles desde producto; verificar preservación de IDs, SKU y precios específicos y la confirmación de borrado sensible.
- [ ] Subir JPEG, PNG, WebP y AVIF válidos; rechazar tipo o tamaño inválido; editar alt/orden, cambiar principal y eliminar con confirmación.
- [ ] Simular error de Blob al subir y eliminar; comprobar feedback y consistencia entre archivo y registro.
- [ ] Previsualizar y confirmar aumentos y disminuciones para todos, categoría, temática y selección; repetir incluyendo y excluyendo ocultos.
- [ ] Cambiar un precio entre preview y confirmación; comprobar que la transacción completa se rechace sin cambios parciales.
- [ ] Crear y editar la configuración única; comprobar nullable, normalización de WhatsApp y URLs inválidas.

## Sitio público y carrito

- [ ] Verificar estados con datos, sin datos y con error de Home y catálogo.
- [ ] Combinar búsqueda, categoría y temática; comprobar URL, compatibilidad del parámetro `banda`, paginación, limpieza y resultado vacío.
- [ ] Abrir productos publicados, históricos `SIN_STOCK`, ocultos, inexistentes, sin imagen y con múltiples imágenes/talles; comprobar que no aparezca stock.
  - Para un producto inexistente, validar por separado el estado visual de no encontrado, la presencia de `noindex` y el estado HTTP observado.
  - No dar por garantizado HTTP 404: con una respuesta transmitida, Next.js puede mostrar el estado de no encontrado y emitir `noindex` devolviendo HTTP 200.
- [ ] Agregar productos con y sin variante, modificar cantidades, eliminar y vaciar con confirmación.
- [ ] Recargar y abrir otra pestaña; comprobar persistencia y sincronización del carrito, además del fallback sin `localStorage`.
- [ ] Renombrar y eliminar un talle presente en un carrito persistido; comprobar actualización o retiro antes de habilitar WhatsApp.
- [ ] Probar JSON corrupto y una versión de persistencia incompatible; comprobar recuperación con carrito vacío.
- [ ] Abrir la consulta individual y la del carrito en WhatsApp; verificar tildes, símbolos, variantes, cantidades, subtotales y total sin doble codificación.
- [ ] Comprobar comportamiento seguro con carrito vacío o WhatsApp ausente/inválido.

## Cobertura final del rediseño

### Administrador y navegación

- [ ] Recorrer Resumen, Catálogo, Gestión y Tienda mediante navegación lateral.
- [ ] Abrir y cerrar el drawer móvil; comprobar scroll, foco visible y navegación por teclado.
- [ ] Confirmar que Imágenes y Talles no aparecen en la navegación principal pero siguen accesibles desde Productos.
- [ ] Revisar dashboard, acciones rápidas, login compacto y enlace al sitio público.
- [ ] Confirmar que todas las rutas administrativas anteriores siguen disponibles.

### Productos, talles e imágenes

- [ ] Crear un producto con categoría existente, categoría nueva, temática existente, temática nueva y sin temática.
- [ ] Editar todos los datos sin perder categoría, temática, talles, SKU, precios específicos ni imágenes.
- [ ] Confirmar la advertencia antes de quitar un talle con SKU o precio específico.
- [ ] Seleccionar varias imágenes, revisar previews, completar textos alternativos y elegir la principal.
- [ ] Simular una carga fallida; confirmar que el producto queda guardado y que el reintento no lo duplica.
- [ ] Simular una respuesta perdida; comprobar recuperación idempotente sin duplicar la fotografía.
- [ ] Agregar, eliminar y cambiar la principal desde edición y desde la herramienta avanzada.

### Categorías y temáticas

- [ ] Revisar listados compactos, estados vacíos y accesos de mantenimiento.
- [ ] Mantener nombre, imagen, descripción, orden y visibilidad.
- [ ] Comprobar la protección al eliminar registros relacionados con productos.
- [ ] Confirmar que una temática admite bandas, equipos y otros conceptos sin reglas hardcodeadas.

### Precios y configuración

- [ ] Confirmar que el contador coincide con la selección manual de precios.
- [ ] Comparar visualmente precios actuales y propuestos, incluidos precios específicos de talles.
- [ ] Guardar por separado identidad, contacto, ubicación e información institucional.
- [ ] Guardar solamente WhatsApp y solamente nombre en una configuración incompleta.
- [ ] Vaciar campos y comprobar `NULL` sin sobrescribir otras secciones.
- [ ] Probar URLs inseguras, WhatsApp inválido y límites de longitud; confirmar errores junto al campo.

### Home y catálogo

- [ ] Revisar Hero, destacados, catálogo, categorías, temáticas, historia, local y contacto con configuración completa y parcial.
- [ ] Comprobar estados sin destacados, categorías, temáticas, productos o imágenes.
- [ ] Abrir y cerrar los filtros móviles mediante teclado y tacto.
- [ ] Quitar búsqueda, categoría y temática individualmente y luego limpiar todos los criterios.
- [ ] Recorrer la paginación conservando filtros y ancla del catálogo.
- [ ] Revisar header, menú móvil, carrito, footer, Instagram, Maps y WhatsApp general.

### Detalle de producto

- [ ] Cambiar la imagen activa mediante todas las miniaturas usando mouse, tacto y teclado.
- [ ] Revisar textos alternativos y estado sin imagen con lector de pantalla.
- [ ] Probar productos sin talles, con un talle y con varios talles y precios específicos.
- [ ] Intentar agregar sin elegir talle cuando corresponde y verificar el error accesible.
- [ ] Agregar cantidades válidas e inválidas y comprobar feedback de éxito/error.
- [ ] Abrir la consulta individual y confirmar que no modifica el carrito ni afirma disponibilidad.

### Carrito y WhatsApp

- [ ] Incrementar, disminuir y escribir cantidades mediante el stepper; probar límites 1 y 99.
- [ ] Eliminar una selección y vaciar todo mediante sus confirmaciones.
- [ ] Verificar subtotales y total informativo después de cada cambio.
- [ ] Revisar la barra inferior móvil, safe-area, foco y ausencia de contenido tapado.
- [ ] Simular error de reconciliación, verificar bloqueo de WhatsApp y reintentar.
- [ ] Abrir la consulta completa y verificar productos, talles, cantidades, precios, subtotales, total y URLs sin doble codificación.
- [ ] Confirmar la aclaración de precio informativo y disponibilidad a confirmar con el comercio.
- [ ] Confirmar que abrir WhatsApp no vacía ni modifica el carrito.

### Responsive, accesibilidad y errores

- [ ] Ejecutar todos los recorridos a 390, 768 y 1280 px.
- [ ] Comprobar que no haya overflow, controles superpuestos ni contenido tapado por barras persistentes.
- [ ] Verificar `aria-pressed` en miniaturas y nombres accesibles en steppers.
- [ ] Confirmar objetivos táctiles de al menos 44 px en móvil.
- [ ] Aumentar zoom a 200 % y verificar reflow sin pérdida de contenido.
- [ ] Activar reducción de movimiento y comprobar que la interfaz siga siendo usable.
- [ ] Forzar estados vacíos, errores y validaciones; comprobar mensajes claros y ausencia de datos sensibles.
- [ ] Documentar navegador, dispositivo, fecha, datos utilizados, resultado y evidencia de cada recorrido.

## Integraciones y operación

- [ ] Confirmar que `DATABASE_URL` y `DIRECT_URL` pertenecen al mismo endpoint, región, proveedor y base de desarrollo antes de ejecutar recorridos con datos.
- [ ] Ejecutar `prisma generate` y `prisma validate` en un clon limpio sin variables PostgreSQL; comprobar que no intenten conectarse.
- [ ] Probar configuraciones PostgreSQL ausentes, parciales, contradictorias y con parámetros duplicados; comprobar que aplicación, Prisma CLI y `admin:crear` fallen antes de construir un cliente y sin revelar secretos.
- [ ] Confirmar que Local, Development y Preview rechazan el endpoint declarado en `DATABASE_PRODUCTION_ENDPOINT_ID`, incluso si las demás variables coinciden entre sí.
- [ ] Confirmar que Vercel Production exige el endpoint productivo y que las variables de sistema `VERCEL` y `VERCEL_ENV` están expuestas.
- [x] Ejecutar el dry-run de materialización y confirmar que no realiza `put`, `del` ni actualizaciones PostgreSQL. Aprobado el 1 de diciembre de 2026.
- [x] Confirmar que el plan identifica por separado URLs Development, Production, externas e inválidas. Aprobado el 1 de diciembre de 2026.
- [x] Tras una autorización independiente, materializar las referencias heredadas y verificar cero URLs productivas en Neon Development. Aprobado el 1 de diciembre de 2026.
- [x] Revisar el informe de posibles huérfanos sin eliminar objetos automáticamente. Aprobado el 2 de diciembre de 2026.
- [x] Ejecutar `npm run images:audit-orphans` sólo tras autorización; confirmar que audita `productos/` y `migraciones/imagenes-heredadas/v1/`, pagina todos los resultados, aplica siete días de antigüedad y realiza cero eliminaciones. Aprobado nuevamente en la auditoría final del 2 de diciembre de 2026 con dos objetos referenciados y cero posibles huérfanos; la comparación adicional sin umbral tampoco encontró objetos sin referencia.
- [ ] Ejecutar el flujo completo contra PostgreSQL/Neon de prueba y comprobar migraciones pendientes antes del deploy.
- [ ] Ejecutar carga y borrado reales contra Vercel Blob de prueba, incluida una caída simulada del proveedor.
- [ ] Confirmar que `BLOB_EXPECTED_STORE_ID` y `BLOB_STORE_ID` coinciden exactamente y que `BLOB_PRODUCTION_STORE_ID` identifica producción en todos los entornos.
- [ ] En Local/Development, confirmar que el Store ID del token estático corresponde al store de desarrollo aunque exista un OIDC temporal sin uso.
- [ ] En Preview/Production, confirmar OIDC sin `BLOB_READ_WRITE_TOKEN`; comprobar mediante el SDK que una credencial OIDC ausente o inválida falla sin activar ningún fallback.
- [ ] Verificar `vercel dev` con el token estático local y aprobar OIDC real únicamente después de un deployment Preview.
- [ ] Confirmar que Local, Development y Preview bloquean el store productivo y que Production rechaza el store de desarrollo.
- [ ] Con una copia controlada de datos, quitar una referencia heredada de otro store y comprobar que desaparece de PostgreSQL sin ejecutar un borrado remoto sobre el almacenamiento de origen.
- [ ] Eliminar un producto de prueba con referencias propias y heredadas; comprobar que sólo se borran físicamente los archivos del store activo y que el mensaje informa la desvinculación externa.
- [x] En localhost, eliminar individualmente la imagen de `PRUEBA AISLAMIENTO DEV`; comprobar confirmación server-side, ausencia de la fila y del blob, conservación del producto y sus talles, y permanencia de las imágenes materializadas. Aprobado el 2 de diciembre de 2026.
- [x] Eliminar luego `PRUEBA AISLAMIENTO DEV` sin imágenes; comprobar la cascada real de sus talles en Neon Development. Aprobado el 2 de diciembre de 2026; las FK efectivas de imágenes y variantes conservaron `ON DELETE CASCADE`.
- [x] Desplegar el código validado en Preview y eliminar allí `PRUEBA AISLAMIENTO PREVIEW`; comprobar la cascada de imagen y talles y la eliminación del blob ordinario Development. Aprobado el 2 de diciembre de 2026 sobre el commit `3795e84`; OIDC queda respaldado por configuración, código y evidencia operativa, sin inspección directa del token efímero del runtime.
- [x] Tras las pruebas Local y Preview, confirmar cero productos, imágenes, talles y blobs asociados a los productos de aislamiento; conservar Remera Jimmy Hendrix, Remera Distorpower y sus dos imágenes materializadas. Aprobado el 2 de diciembre de 2026 mediante auditoría final de sólo lectura: dos productos, cinco variantes, dos referencias Development y cero objetos huérfanos en los prefijos auditados.
- [ ] Si PostgreSQL confirma y Blob falla, detenerse, conservar el pathname registrado, informar el posible huérfano y no ejecutar correcciones destructivas sin autorización.
- [ ] Invocar una Server Action destructiva sin su valor de confirmación y comprobar que no llega a PostgreSQL; recordar que esta barrera complementa y no sustituye autenticación/autorización.
- [ ] Probar una identidad Blob ausente o contradictoria y comprobar que las cargas, recuperaciones y borrados físicos quedan bloqueados sin exponer secretos.
- [ ] Revisar consola del navegador, logs del servidor, enlaces externos y respuestas 404/500 durante todos los recorridos.
- [ ] Medir Home, catálogo y detalle con Lighthouse en mobile; registrar LCP, CLS, INP y oportunidades antes de autorizar deploy.

## Preparación de integración y Production

Las comprobaciones marcadas como **Repositorio** pueden resolverse localmente sin
conectarse a servicios productivos. Las marcadas como **Manual** requieren inspección
en Neon o Vercel y no deben completarse por inferencia.

- [ ] **Repositorio:** actualizar referencias remotas y confirmar que `origin/main`
  continúa siendo ancestro del commit validado, sin commits exclusivos ni conflictos.
- [ ] **Repositorio:** revisar el diff acumulado completo, no sólo el último commit, y
  repetir lint, typecheck, 247 tests, build, formato, Prisma validate y
  `git diff --check` sobre el resultado exacto a integrar.
- [ ] **Repositorio:** confirmar que el lockfile y las versiones de dependencias no
  cambian inesperadamente y revisar cualquier política `allowScripts` antes de
  aprobarla; no permitir scripts en bloque.
- [ ] **Repositorio:** comprobar que el schema contiene los diez campos opcionales de
  `configuracion_tienda` y que la migración
  `20261116000000_configuracion_tienda_campos_opcionales` está versionada.
- [ ] **Manual — Neon:** identificar proyecto, rama, endpoint y base de Production;
  confirmar por separado las conexiones pooled y directas sin copiar sus secretos a
  logs ni al entorno local.
- [ ] **Manual — Neon:** consultar `_prisma_migrations` y comparar el schema efectivo;
  determinar si la migración versionada está pendiente. No desplegar el nuevo código
  antes de resolver el orden de aplicación autorizado.
- [ ] **Manual — Vercel:** confirmar que `DATABASE_URL`, `DIRECT_URL`,
  `DATABASE_EXPECTED_ENDPOINT_ID`, `DATABASE_EXPECTED_NAME` y
  `DATABASE_PRODUCTION_ENDPOINT_ID` tienen alcance exclusivo Production y describen
  exactamente el recurso productivo.
- [ ] **Manual — Vercel:** confirmar que `BLOB_EXPECTED_STORE_ID`, `BLOB_STORE_ID` y
  `BLOB_PRODUCTION_STORE_ID` seleccionan exactamente Blob Production y que
  `BLOB_READ_WRITE_TOKEN` no existe en Production.
- [ ] **Manual — Vercel:** confirmar conexión Blob mediante OIDC y variables de
  sistema habilitadas. La presencia y uso efectivo de la credencial del runtime no se
  aprueban sólo por revisar el código.
- [ ] **Manual — Vercel:** confirmar Production Branch `main`, promoción manual,
  asignación automática de dominios desactivada y dominio
  `alcohol-rockeria.vercel.app` sin reasignarlo todavía.
- [ ] **Manual — Vercel:** inventariar el deployment productivo vigente y su alias. El
  deployment involuntario de `96174ef` perteneciente a Preview no debe asumirse igual
  a `main`, al commit validado ni al futuro artefacto Production.
- [ ] **Manual — Vercel:** revisar el log de instalación y build, versión efectiva de
  Node/npm, advertencia `cache-dir` y scripts omitidos antes de autorizar Production.
- [ ] Definir rollback antes de integrar: conservar el identificador del deployment
  productivo estable y el commit anterior de `main`; ante una regresión, detener la
  promoción y restaurar el alias sólo mediante una autorización independiente. Un
  rollback de aplicación no revierte migraciones de base de datos.
- [ ] Tras un deployment Production autorizado, ejecutar primero smoke tests de sólo
  lectura: Home, catálogo, detalle, imágenes existentes, login, panel y listados. No
  crear, editar ni eliminar datos o blobs durante esa primera validación.
