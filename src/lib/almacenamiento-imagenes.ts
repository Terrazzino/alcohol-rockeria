import "server-only";

import { del, head, list, put } from "@vercel/blob";

import {
  clasificarReferenciaBlob,
  resolverIdentidadBlob,
  type CodigoConfiguracionBlob,
  type ResultadoIdentidadBlob,
} from "@/domain/identidad-blob";
import type { BlobCargaImagen } from "@/domain/imagenes";
import { validarPathnameImagenProducto } from "@/domain/pathnames-imagenes";

const EXTENSIONES_POR_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

export type ResultadoEliminacionImagenAlmacenada =
  | { estado: "eliminada" }
  | { estado: "referencia_productiva" }
  | { estado: "referencia_externa" }
  | { estado: "referencia_compartida" }
  | { estado: "pathname_no_autorizado" }
  | { estado: "otro_producto" }
  | { estado: "url_invalida" }
  | { estado: "configuracion_invalida"; codigo: CodigoConfiguracionBlob };

export interface SolicitudEliminacionImagenAlmacenada {
  rutaImagen: string;
  productoId: string;
  referenciadaPorOtroRegistro?: boolean;
}

export interface ResumenEliminacionImagenesAlmacenadas {
  eliminadas: number;
  referenciasProductivas: number;
  referenciasExternas: number;
  referenciasCompartidas: number;
  pathnamesNoAutorizados: number;
  referenciasOtroProducto: number;
  urlsInvalidas: number;
  configuracionesInvalidas: number;
  fallidas: number;
}

export class ErrorConfiguracionAlmacenamientoBlob extends Error {
  constructor(public readonly codigo: CodigoConfiguracionBlob) {
    super("La identidad del almacenamiento Blob no pudo verificarse.");
    this.name = "ErrorConfiguracionAlmacenamientoBlob";
  }
}

export type CodigoOperacionBlob = "SUBIR" | "LISTAR" | "LEER" | "ELIMINAR";

export class ErrorOperacionAlmacenamientoBlob extends Error {
  constructor(public readonly codigo: CodigoOperacionBlob) {
    super("La operación con el almacenamiento Blob no pudo completarse.");
    this.name = "ErrorOperacionAlmacenamientoBlob";
  }
}

type IdentidadBlobValida = Extract<ResultadoIdentidadBlob, { valida: true }>;

export function resolverIdentidadBlobActiva() {
  return resolverIdentidadBlob({
    expectedStoreId: process.env.BLOB_EXPECTED_STORE_ID,
    productionStoreId: process.env.BLOB_PRODUCTION_STORE_ID,
    storeId: process.env.BLOB_STORE_ID,
    readWriteToken: process.env.BLOB_READ_WRITE_TOKEN,
    vercel: process.env.VERCEL,
    vercelEnv: process.env.VERCEL_ENV,
  });
}

function exigirIdentidadActiva() {
  const identidad = resolverIdentidadBlobActiva();
  if (!identidad.valida) {
    throw new ErrorConfiguracionAlmacenamientoBlob(identidad.codigo);
  }
  return identidad;
}

function opcionesAutenticacion(identidad: IdentidadBlobValida) {
  return identidad.modo === "token_estatico"
    ? { token: identidad.token }
    : { storeId: identidad.storeId };
}

async function ejecutarOperacionBlob<T>(
  codigo: CodigoOperacionBlob,
  operacion: () => Promise<T>,
) {
  try {
    return await operacion();
  } catch {
    throw new ErrorOperacionAlmacenamientoBlob(codigo);
  }
}

function exigirReferenciaPropia(
  rutaImagen: string,
  identidad = exigirIdentidadActiva(),
) {
  const referencia = clasificarReferenciaBlob(rutaImagen, identidad);
  if (referencia.tipo !== "propia") {
    throw new Error(
      "La referencia no pertenece al almacenamiento Blob autorizado.",
    );
  }
  return referencia.url;
}

export async function subirImagenProducto(productoId: string, archivo: File) {
  const identidad = exigirIdentidadActiva();
  const extension =
    EXTENSIONES_POR_MIME[archivo.type as keyof typeof EXTENSIONES_POR_MIME];
  if (!extension) throw new Error("Formato de imagen no soportado.");

  const blob = await ejecutarOperacionBlob("SUBIR", () =>
    put(
      `productos/${productoId}/${crypto.randomUUID()}.${extension}`,
      archivo,
      {
        access: "public",
        addRandomSuffix: false,
        contentType: archivo.type,
        ...opcionesAutenticacion(identidad),
      },
    ),
  );
  exigirReferenciaPropia(blob.url, identidad);
  return blob;
}

export async function calcularHuellaArchivo(archivo: File) {
  const bytes = await archivo.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function crearPathnameCargaImagen(
  productoId: string,
  cargaId: string,
  huella: string,
  tipo: string,
) {
  const extension =
    EXTENSIONES_POR_MIME[tipo as keyof typeof EXTENSIONES_POR_MIME];
  if (!extension) throw new Error("Formato de imagen no soportado.");
  return `productos/${productoId}/${cargaId}-${huella}.${extension}`;
}

export async function buscarBlobsCargaImagen(
  productoId: string,
  cargaId: string,
): Promise<BlobCargaImagen[]> {
  const identidad = exigirIdentidadActiva();
  const autenticacion = opcionesAutenticacion(identidad);
  const resultado = await ejecutarOperacionBlob("LISTAR", () =>
    list({
      prefix: `productos/${productoId}/${cargaId}-`,
      limit: 10,
      ...autenticacion,
    }),
  );
  return Promise.all(
    resultado.blobs.map(async (blob) => {
      const rutaPropia = exigirReferenciaPropia(blob.url, identidad);
      const metadata = await ejecutarOperacionBlob("LEER", () =>
        head(rutaPropia, autenticacion),
      );
      exigirReferenciaPropia(metadata.url, identidad);
      return {
        pathname: metadata.pathname,
        url: metadata.url,
        contentType: metadata.contentType,
        size: metadata.size,
      };
    }),
  );
}

export async function subirImagenProductoIdempotente(
  pathname: string,
  archivo: File,
): Promise<BlobCargaImagen> {
  const identidad = exigirIdentidadActiva();
  const blob = await ejecutarOperacionBlob("SUBIR", () =>
    put(pathname, archivo, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: archivo.type,
      ...opcionesAutenticacion(identidad),
    }),
  );
  exigirReferenciaPropia(blob.url, identidad);
  return {
    pathname: blob.pathname,
    url: blob.url,
    contentType: blob.contentType,
    size: archivo.size,
  };
}

export async function eliminarImagenAlmacenada(
  solicitud: SolicitudEliminacionImagenAlmacenada,
): Promise<ResultadoEliminacionImagenAlmacenada> {
  const identidad = resolverIdentidadBlobActiva();
  if (!identidad.valida) {
    return {
      estado: "configuracion_invalida",
      codigo: identidad.codigo,
    };
  }

  const referencia = clasificarReferenciaBlob(solicitud.rutaImagen, identidad);
  if (referencia.tipo === "invalida") return { estado: "url_invalida" };
  if (referencia.tipo === "productiva") {
    return { estado: "referencia_productiva" };
  }
  if (referencia.tipo === "externa") {
    return { estado: "referencia_externa" };
  }

  const pathname = validarPathnameImagenProducto(
    new URL(referencia.url).pathname,
    solicitud.productoId,
  );
  if (!pathname.valido) {
    return {
      estado:
        pathname.codigo === "OTRO_PRODUCTO"
          ? "otro_producto"
          : "pathname_no_autorizado",
    };
  }
  if (solicitud.referenciadaPorOtroRegistro) {
    return { estado: "referencia_compartida" };
  }

  await ejecutarOperacionBlob("ELIMINAR", () =>
    del(referencia.url, opcionesAutenticacion(identidad)),
  );
  return { estado: "eliminada" };
}

export async function eliminarImagenPropiaAlmacenada(
  rutaImagen: string,
  productoId: string,
) {
  const resultado = await eliminarImagenAlmacenada({
    rutaImagen,
    productoId,
  });
  if (resultado.estado !== "eliminada") {
    throw new Error(
      "La compensación se bloqueó porque el archivo no pertenece al almacenamiento autorizado.",
    );
  }
}

export async function eliminarImagenesAlmacenadas(
  solicitudes: SolicitudEliminacionImagenAlmacenada[],
): Promise<ResumenEliminacionImagenesAlmacenadas> {
  const resumen: ResumenEliminacionImagenesAlmacenadas = {
    eliminadas: 0,
    referenciasProductivas: 0,
    referenciasExternas: 0,
    referenciasCompartidas: 0,
    pathnamesNoAutorizados: 0,
    referenciasOtroProducto: 0,
    urlsInvalidas: 0,
    configuracionesInvalidas: 0,
    fallidas: 0,
  };

  await Promise.all(
    solicitudes.map(async (solicitud) => {
      try {
        const resultado = await eliminarImagenAlmacenada(solicitud);
        if (resultado.estado === "eliminada") resumen.eliminadas += 1;
        if (resultado.estado === "referencia_productiva") {
          resumen.referenciasProductivas += 1;
        }
        if (resultado.estado === "referencia_externa") {
          resumen.referenciasExternas += 1;
        }
        if (resultado.estado === "referencia_compartida") {
          resumen.referenciasCompartidas += 1;
        }
        if (resultado.estado === "pathname_no_autorizado") {
          resumen.pathnamesNoAutorizados += 1;
        }
        if (resultado.estado === "otro_producto") {
          resumen.referenciasOtroProducto += 1;
        }
        if (resultado.estado === "url_invalida") resumen.urlsInvalidas += 1;
        if (resultado.estado === "configuracion_invalida") {
          resumen.configuracionesInvalidas += 1;
        }
      } catch {
        resumen.fallidas += 1;
      }
    }),
  );

  return resumen;
}
