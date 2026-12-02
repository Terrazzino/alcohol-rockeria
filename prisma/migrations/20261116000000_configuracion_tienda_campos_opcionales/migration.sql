-- Los valores existentes se conservan. Sólo se habilita NULL para permitir
-- configurar cada dato del comercio de forma independiente.
--
-- Los CHECK de contenido existentes son compatibles con NULL en PostgreSQL:
-- una expresión UNKNOWN no viola un CHECK. Se mantienen para rechazar cadenas
-- no nulas vacías en nombre, título, WhatsApp, dirección y horarios.
ALTER TABLE "configuracion_tienda"
  ALTER COLUMN "nombre_tienda" DROP NOT NULL,
  ALTER COLUMN "titulo_principal" DROP NOT NULL,
  ALTER COLUMN "subtitulo_principal" DROP NOT NULL,
  ALTER COLUMN "numero_whatsapp" DROP NOT NULL,
  ALTER COLUMN "url_instagram" DROP NOT NULL,
  ALTER COLUMN "direccion" DROP NOT NULL,
  ALTER COLUMN "url_maps" DROP NOT NULL,
  ALTER COLUMN "horarios" DROP NOT NULL,
  ALTER COLUMN "texto_historia" DROP NOT NULL,
  ALTER COLUMN "texto_contacto" DROP NOT NULL;
