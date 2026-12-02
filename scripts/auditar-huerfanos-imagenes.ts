import { list } from "@vercel/blob";
import { config } from "dotenv";

import {
  detectarPosiblesHuerfanosImagenes,
  listarBlobsAuditablesPaginados,
  type BlobAuditableImagen,
} from "../src/domain/auditoria-huerfanos-imagenes";
import {
  clasificarReferenciaBlob,
  resolverIdentidadBlob,
} from "../src/domain/identidad-blob";
import { obtenerConfiguracionBaseDatos } from "../src/lib/configuracion-base-datos";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const PREFIJOS_AUDITADOS = [
  "productos/",
  "migraciones/imagenes-heredadas/v1/",
] as const;

function exigirInvocacionSoloLectura(argumentos: string[]) {
  if (argumentos.length > 0) {
    throw new Error(
      "La auditoría no acepta opciones: siempre se ejecuta en modo de sólo lectura.",
    );
  }
}

function resolverIdentidadDevelopment() {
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
  if (
    identidad.contexto !== "local" ||
    identidad.modo !== "token_estatico" ||
    identidad.storeId === identidad.productionStoreId
  ) {
    throw new Error(
      "La auditoría sólo admite el store Development validado desde Local.",
    );
  }
  return identidad;
}

async function ejecutar() {
  exigirInvocacionSoloLectura(process.argv.slice(2));
  const baseDatos = obtenerConfiguracionBaseDatos();
  if (
    baseDatos.contexto !== "local" ||
    baseDatos.endpointId === process.env.DATABASE_PRODUCTION_ENDPOINT_ID
  ) {
    throw new Error(
      "La auditoría sólo admite Neon Development validado desde Local.",
    );
  }
  const identidad = resolverIdentidadDevelopment();
  const autenticacion = { token: identidad.token };
  const { crearClientePrisma } =
    await import("../src/lib/crear-cliente-prisma");
  const prisma = crearClientePrisma(baseDatos.directUrl);

  try {
    const [referencias, paginas] = await Promise.all([
      prisma.imagenProducto.findMany({ select: { rutaImagen: true } }),
      Promise.all(
        PREFIJOS_AUDITADOS.map((prefijo) =>
          listarBlobsAuditablesPaginados({
            prefijo,
            listarPagina: async (prefix, cursor) => {
              const pagina = await list({
                prefix,
                limit: 1000,
                cursor,
                ...autenticacion,
              });
              return {
                blobs: pagina.blobs.map((blob): BlobAuditableImagen => ({
                  pathname: blob.pathname,
                  url: blob.url,
                  uploadedAt: blob.uploadedAt,
                  size: blob.size,
                })),
                hasMore: pagina.hasMore,
                cursor: pagina.cursor,
              };
            },
          }),
        ),
      ),
    ]);
    const blobs = paginas.flat();
    const rutasReferenciadas = new Set(
      referencias.map(({ rutaImagen }) => rutaImagen),
    );
    const posiblesHuerfanos = detectarPosiblesHuerfanosImagenes({
      blobs,
      rutasReferenciadas,
      esReferenciaPropia: (url) =>
        clasificarReferenciaBlob(url, identidad).tipo === "propia",
    });

    console.info(
      JSON.stringify(
        {
          modo: "solo-lectura",
          entorno: "development",
          prefijosAuditados: PREFIJOS_AUDITADOS,
          archivosInspeccionados: blobs.length,
          referenciasPostgreSQL: rutasReferenciadas.size,
          posiblesHuerfanos: posiblesHuerfanos.map((blob) => ({
            pathname: blob.pathname,
            uploadedAt: blob.uploadedAt.toISOString(),
            size: blob.size,
            motivo: blob.motivo,
          })),
          eliminacionesRealizadas: 0,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

ejecutar().catch((error: unknown) => {
  const mensaje =
    error instanceof Error ? error.message : "Ocurrió un error desconocido.";
  console.error(`Auditoría cancelada: ${mensaje}`);
  process.exitCode = 1;
});
