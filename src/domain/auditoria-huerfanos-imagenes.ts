export const ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS = 7 * 24 * 60 * 60 * 1000;

export interface BlobAuditableImagen {
  pathname: string;
  url: string;
  uploadedAt: Date;
  size: number;
}

export interface PosibleHuerfanoImagen extends BlobAuditableImagen {
  motivo: "SIN_REFERENCIA_Y_FUERA_DE_CARGA_EN_CURSO";
}

export interface PaginaBlobsAuditables {
  blobs: BlobAuditableImagen[];
  hasMore: boolean;
  cursor?: string;
}

export async function listarBlobsAuditablesPaginados({
  prefijo,
  listarPagina,
}: {
  prefijo: string;
  listarPagina: (
    prefijo: string,
    cursor?: string,
  ) => Promise<PaginaBlobsAuditables>;
}) {
  const blobs: BlobAuditableImagen[] = [];
  let cursor: string | undefined;
  do {
    const pagina = await listarPagina(prefijo, cursor);
    blobs.push(...pagina.blobs);
    if (pagina.hasMore && !pagina.cursor) {
      throw new Error("La paginación Blob no devolvió un cursor seguro.");
    }
    cursor = pagina.hasMore ? pagina.cursor : undefined;
  } while (cursor);
  return blobs;
}

export function detectarPosiblesHuerfanosImagenes({
  blobs,
  rutasReferenciadas,
  esReferenciaPropia,
  ahora = new Date(),
}: {
  blobs: BlobAuditableImagen[];
  rutasReferenciadas: ReadonlySet<string>;
  esReferenciaPropia: (url: string) => boolean;
  ahora?: Date;
}) {
  const limite = ahora.getTime() - ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS;

  return blobs.flatMap<PosibleHuerfanoImagen>((blob) => {
    if (
      !esReferenciaPropia(blob.url) ||
      rutasReferenciadas.has(blob.url) ||
      blob.uploadedAt.getTime() >= limite
    ) {
      return [];
    }
    return [
      {
        ...blob,
        motivo: "SIN_REFERENCIA_Y_FUERA_DE_CARGA_EN_CURSO",
      },
    ];
  });
}
