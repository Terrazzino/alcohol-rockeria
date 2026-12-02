import { describe, expect, it, vi } from "vitest";

import {
  ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS,
  detectarPosiblesHuerfanosImagenes,
  listarBlobsAuditablesPaginados,
} from "./auditoria-huerfanos-imagenes";

const AHORA = new Date("2026-12-02T12:00:00.000Z");

function blob(pathname: string, antiguedadMs: number, host = "dev") {
  return {
    pathname,
    url: `https://${host}.public.blob.vercel-storage.com/${pathname}`,
    uploadedAt: new Date(AHORA.getTime() - antiguedadMs),
    size: 1024,
  };
}

describe("auditoría de posibles huérfanos de imágenes", () => {
  it("recorre todas las páginas de un prefijo", async () => {
    const primero = blob("productos/uno.webp", 1);
    const segundo = blob("productos/dos.webp", 1);
    const listarPagina = vi
      .fn()
      .mockResolvedValueOnce({
        blobs: [primero],
        hasMore: true,
        cursor: "pagina-2",
      })
      .mockResolvedValueOnce({ blobs: [segundo], hasMore: false });

    await expect(
      listarBlobsAuditablesPaginados({
        prefijo: "productos/",
        listarPagina,
      }),
    ).resolves.toEqual([primero, segundo]);
    expect(listarPagina).toHaveBeenNthCalledWith(2, "productos/", "pagina-2");
  });

  it("informa blobs ordinarios y materializados antiguos sin referencia", () => {
    const antiguos = [
      blob(
        "productos/11111111-1111-4111-8111-111111111111/imagen.webp",
        ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS + 1,
      ),
      blob(
        "migraciones/imagenes-heredadas/v1/11111111-1111-4111-8111-111111111111/imagen-hash.jpg",
        ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS + 1,
      ),
    ];

    expect(
      detectarPosiblesHuerfanosImagenes({
        blobs: antiguos,
        rutasReferenciadas: new Set(),
        esReferenciaPropia: () => true,
        ahora: AHORA,
      }),
    ).toHaveLength(2);
  });

  it("excluye referencias vigentes, cargas recientes y otros stores", () => {
    const referenciado = blob(
      "productos/11111111-1111-4111-8111-111111111111/referenciada.webp",
      ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS + 1,
    );
    const reciente = blob(
      "productos/11111111-1111-4111-8111-111111111111/reciente.webp",
      ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS - 1,
    );
    const externo = blob(
      "productos/11111111-1111-4111-8111-111111111111/externa.webp",
      ANTIGUEDAD_MINIMA_HUERFANO_IMAGEN_MS + 1,
      "otro",
    );

    expect(
      detectarPosiblesHuerfanosImagenes({
        blobs: [referenciado, reciente, externo],
        rutasReferenciadas: new Set([referenciado.url]),
        esReferenciaPropia: (url) => url.includes("//dev."),
        ahora: AHORA,
      }),
    ).toEqual([]);
  });
});
