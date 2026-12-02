import { describe, expect, it, vi } from "vitest";

import type { ImagenProductoListado } from "@/domain/imagenes";

import {
  ejecutarCargaImagenIdempotente,
  type BlobCargaImagen,
  type DependenciasCargaImagenIdempotente,
} from "./servicio-carga-idempotente";

const pathname = "productos/producto/carga-huella.webp";
const datos = {
  textoAlternativo: "Remera negra",
  orden: 0,
  esPrincipal: true,
};
const blob: BlobCargaImagen = {
  pathname,
  url: `https://store.public.blob.vercel-storage.com/${pathname}`,
  contentType: "image/webp",
  size: 1024,
};
const imagen: ImagenProductoListado = {
  id: "imagen-1",
  rutaImagen: blob.url,
  textoAlternativo: datos.textoAlternativo,
  orden: 0,
  esPrincipal: true,
  creadoEn: new Date("2026-01-01T00:00:00Z"),
};

function dependencias(
  parciales: Partial<DependenciasCargaImagenIdempotente> = {},
): DependenciasCargaImagenIdempotente {
  return {
    buscarRegistroPorCarga: vi.fn().mockResolvedValue(null),
    buscarRegistroPorRuta: vi.fn().mockResolvedValue(null),
    buscarBlobs: vi.fn().mockResolvedValue([]),
    subirBlob: vi.fn().mockResolvedValue(blob),
    persistir: vi.fn().mockResolvedValue(imagen),
    eliminarBlob: vi.fn().mockResolvedValue(undefined),
    esReferenciaPropia: vi.fn().mockReturnValue(true),
    ...parciales,
  };
}

function ejecutar(deps: DependenciasCargaImagenIdempotente) {
  return ejecutarCargaImagenIdempotente({
    pathnameEsperado: pathname,
    tipoEsperado: blob.contentType,
    tamanoEsperado: blob.size,
    datos,
    dependencias: deps,
  });
}

describe("carga idempotente de imágenes", () => {
  it("recupera una respuesta perdida sin volver a subir ni duplicar", async () => {
    const deps = dependencias({
      buscarRegistroPorCarga: vi.fn().mockResolvedValue(imagen),
    });

    await expect(ejecutar(deps)).resolves.toMatchObject({
      exito: true,
      recuperada: true,
    });
    expect(deps.subirBlob).not.toHaveBeenCalled();
    expect(deps.persistir).not.toHaveBeenCalled();
  });

  it("rechaza reutilizar el identificador con otra fotografía", async () => {
    const deps = dependencias({
      buscarRegistroPorCarga: vi.fn().mockResolvedValue({
        ...imagen,
        rutaImagen:
          "https://store.public.blob.vercel-storage.com/productos/producto/carga-otrahuella.webp",
      }),
    });

    await expect(ejecutar(deps)).resolves.toMatchObject({
      exito: false,
      codigo: "IDENTIFICADOR_REUTILIZADO",
    });
    expect(deps.subirBlob).not.toHaveBeenCalled();
  });

  it("rechaza recuperar una ruta coincidente de otro almacenamiento", async () => {
    const deps = dependencias({
      buscarRegistroPorCarga: vi.fn().mockResolvedValue(imagen),
      esReferenciaPropia: vi.fn().mockReturnValue(false),
    });

    await expect(ejecutar(deps)).resolves.toMatchObject({
      exito: false,
      codigo: "IDENTIFICADOR_REUTILIZADO",
    });
    expect(deps.subirBlob).not.toHaveBeenCalled();
    expect(deps.persistir).not.toHaveBeenCalled();
  });

  it("rechaza una URL propia cuyo pathname sólo contiene al esperado", async () => {
    const deps = dependencias({
      buscarRegistroPorCarga: vi.fn().mockResolvedValue({
        ...imagen,
        rutaImagen: `https://store.public.blob.vercel-storage.com/otro/${pathname}`,
      }),
    });

    await expect(ejecutar(deps)).resolves.toMatchObject({
      exito: false,
      codigo: "IDENTIFICADOR_REUTILIZADO",
    });
    expect(deps.subirBlob).not.toHaveBeenCalled();
  });

  it("recupera un Blob huérfano compatible y preserva la selección principal", async () => {
    const deps = dependencias({
      buscarBlobs: vi.fn().mockResolvedValue([blob]),
    });

    await expect(ejecutar(deps)).resolves.toMatchObject({
      exito: true,
      recuperada: true,
    });
    expect(deps.subirBlob).not.toHaveBeenCalled();
    expect(deps.persistir).toHaveBeenCalledWith(blob.url, datos);
  });

  it("considera éxito si PostgreSQL confirmó antes de perderse la respuesta", async () => {
    const deps = dependencias({
      persistir: vi.fn().mockRejectedValue(new Error("respuesta perdida")),
      buscarRegistroPorRuta: vi.fn().mockResolvedValue(imagen),
    });

    await expect(ejecutar(deps)).resolves.toMatchObject({
      exito: true,
      recuperada: true,
    });
    expect(deps.eliminarBlob).not.toHaveBeenCalled();
  });

  it("compensa el Blob cuando falla PostgreSQL", async () => {
    const deps = dependencias({
      persistir: vi.fn().mockRejectedValue(new Error("PostgreSQL")),
    });

    await expect(ejecutar(deps)).resolves.toEqual({
      exito: false,
      codigo: "PERSISTENCIA",
      limpiezaFallida: false,
    });
    expect(deps.eliminarBlob).toHaveBeenCalledWith(blob.url);
  });

  it("informa el fallo parcial si tampoco puede compensar el Blob", async () => {
    const deps = dependencias({
      persistir: vi.fn().mockRejectedValue(new Error("PostgreSQL")),
      eliminarBlob: vi.fn().mockRejectedValue(new Error("Blob")),
    });

    await expect(ejecutar(deps)).resolves.toEqual({
      exito: false,
      codigo: "PERSISTENCIA",
      limpiezaFallida: true,
    });
  });
});
