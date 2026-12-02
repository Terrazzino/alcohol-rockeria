import { BlobNotFoundError, head, list, put } from "@vercel/blob";
import { config } from "dotenv";

import { Prisma } from "../src/generated/prisma/client";
import {
  clasificarReferenciaBlob,
  resolverIdentidadBlob,
} from "../src/domain/identidad-blob";
import {
  ejecutarMaterializacionImagenes,
  ErrorMaterializacionImagenes,
  PREFIJO_MATERIALIZACION_IMAGENES,
  resolverModoMaterializacion,
  type BlobMaterializacion,
  type CambioReferenciaImagen,
  type ReferenciaImagenMaterializable,
} from "../src/domain/materializacion-imagenes";
import { obtenerConfiguracionBaseDatos } from "../src/lib/configuracion-base-datos";
import { descargarImagenPublicaConLimites } from "../src/lib/descarga-imagen-remota";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

function resolverIdentidadSegura() {
  const identidad = resolverIdentidadBlob({
    expectedStoreId: process.env.BLOB_EXPECTED_STORE_ID,
    productionStoreId: process.env.BLOB_PRODUCTION_STORE_ID,
    storeId: process.env.BLOB_STORE_ID,
    readWriteToken: process.env.BLOB_READ_WRITE_TOKEN,
    vercel: process.env.VERCEL,
    vercelEnv: process.env.VERCEL_ENV,
  });
  if (!identidad.valida) {
    throw new Error(`Configuración Blob inválida: ${identidad.codigo}.`);
  }
  if (identidad.contexto !== "local" || identidad.modo !== "token_estatico") {
    throw new Error(
      "La herramienta sólo puede ejecutarse localmente con el store Development validado.",
    );
  }
  if (identidad.storeId === identidad.productionStoreId) {
    throw new Error("El store de destino no puede ser Production.");
  }
  return identidad;
}

function resumirResultado(
  resultado: Awaited<ReturnType<typeof ejecutarMaterializacionImagenes>>,
) {
  return {
    modo: resultado.modo,
    referencias: {
      development: resultado.referenciasPropias,
      production: resultado.referenciasProductivas,
      externas: resultado.referenciasExternas,
      invalidas: resultado.referenciasInvalidas,
    },
    imagenes: resultado.items.map((item) => ({
      producto: item.productoNombre,
      estado: item.estado,
      pathnameDestino: item.pathnameDestino,
    })),
    cambiosAplicados: resultado.cambiosAplicados,
    posiblesHuerfanos: resultado.posiblesHuerfanos.map((blob) => ({
      pathname: blob.pathname,
      uploadedAt: blob.uploadedAt.toISOString(),
      motivo: blob.motivo,
    })),
    nota: "Los posibles huérfanos sólo se informan. Esta herramienta nunca los elimina.",
  };
}

async function ejecutar() {
  const modo = resolverModoMaterializacion(process.argv.slice(2));
  const baseDatos = obtenerConfiguracionBaseDatos();
  if (baseDatos.contexto !== "local") {
    throw new Error("La herramienta sólo admite el contexto local.");
  }
  const identidad = resolverIdentidadSegura();
  const clasificar = (url: string) =>
    clasificarReferenciaBlob(url, identidad).tipo;
  const autenticacion = { token: identidad.token };

  const { crearClientePrisma } =
    await import("../src/lib/crear-cliente-prisma");
  const prisma = crearClientePrisma(baseDatos.directUrl);

  try {
    const filas = await prisma.imagenProducto.findMany({
      select: {
        id: true,
        productoId: true,
        rutaImagen: true,
        producto: { select: { nombre: true } },
      },
      orderBy: [{ productoId: "asc" }, { id: "asc" }],
    });
    const referencias: ReferenciaImagenMaterializable[] = filas.map((fila) => ({
      id: fila.id,
      productoId: fila.productoId,
      productoNombre: fila.producto.nombre,
      rutaImagen: fila.rutaImagen,
    }));

    const buscarDestino = async (pathname: string) => {
      try {
        const blob = await head(pathname, autenticacion);
        return {
          pathname: blob.pathname,
          url: blob.url,
          contentType: blob.contentType,
          size: blob.size,
          uploadedAt: blob.uploadedAt,
        } satisfies BlobMaterializacion;
      } catch (error) {
        if (error instanceof BlobNotFoundError) return null;
        throw error;
      }
    };

    const resultado = await ejecutarMaterializacionImagenes({
      modo,
      referencias,
      dependencias: {
        clasificarReferencia: clasificar,
        descargar: (url) =>
          descargarImagenPublicaConLimites({ url, clasificar }),
        buscarDestino,
        subirDestino: async (pathname, contenido, contentType) => {
          const blob = await put(pathname, Buffer.from(contenido), {
            access: "public",
            addRandomSuffix: false,
            allowOverwrite: false,
            contentType,
            ...autenticacion,
          });
          return {
            pathname: blob.pathname,
            url: blob.url,
            contentType: blob.contentType,
            size: contenido.byteLength,
          };
        },
        aplicarCambiosAtomicos: async (cambios: CambioReferenciaImagen[]) => {
          await prisma.$transaction(
            async (transaccion) => {
              for (const cambio of cambios) {
                const actualizado = await transaccion.imagenProducto.updateMany(
                  {
                    where: {
                      id: cambio.id,
                      rutaImagen: cambio.rutaAnterior,
                    },
                    data: { rutaImagen: cambio.rutaNueva },
                  },
                );
                if (actualizado.count === 1) continue;

                const actual = await transaccion.imagenProducto.findUnique({
                  where: { id: cambio.id },
                  select: { rutaImagen: true },
                });
                if (actual?.rutaImagen !== cambio.rutaNueva) {
                  throw new Error(
                    "Una referencia cambió concurrentemente; se revirtió toda la actualización.",
                  );
                }
              }
            },
            { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
          );
        },
        listarStaging: async () => {
          const blobs: BlobMaterializacion[] = [];
          let cursor: string | undefined;
          do {
            const pagina = await list({
              prefix: `${PREFIJO_MATERIALIZACION_IMAGENES}/`,
              limit: 1000,
              cursor,
              ...autenticacion,
            });
            blobs.push(
              ...pagina.blobs.map((blob) => ({
                pathname: blob.pathname,
                url: blob.url,
                contentType: "application/octet-stream",
                size: blob.size,
                uploadedAt: blob.uploadedAt,
              })),
            );
            cursor = pagina.hasMore ? pagina.cursor : undefined;
          } while (cursor);
          return blobs;
        },
        obtenerRutasReferenciadas: async () => {
          const rutas = await prisma.imagenProducto.findMany({
            select: { rutaImagen: true },
          });
          return new Set(rutas.map(({ rutaImagen }) => rutaImagen));
        },
      },
    });

    console.info(JSON.stringify(resumirResultado(resultado), null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

ejecutar().catch((error: unknown) => {
  const mensaje =
    error instanceof ErrorMaterializacionImagenes
      ? `${error.message} Código: ${error.codigo}.`
      : error instanceof Error
        ? error.message
        : "Ocurrió un error desconocido.";
  console.error(`Materialización cancelada: ${mensaje}`);
  process.exitCode = 1;
});
