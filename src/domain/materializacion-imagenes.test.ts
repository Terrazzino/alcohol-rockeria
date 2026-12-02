import { describe, expect, it, vi } from "vitest";

import {
  ejecutarMaterializacionImagenes,
  resolverModoMaterializacion,
  type BlobMaterializacion,
  type DependenciasMaterializacionImagenes,
  type ReferenciaImagenMaterializable,
} from "./materializacion-imagenes";

const URL_PRODUCCION =
  "https://prod.public.blob.vercel-storage.com/productos/original.jpg";
const URL_DESARROLLO =
  "https://dev.public.blob.vercel-storage.com/migraciones/destino.jpg";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const referencia: ReferenciaImagenMaterializable = {
  id: "22222222-2222-4222-8222-222222222222",
  productoId: "11111111-1111-4111-8111-111111111111",
  productoNombre: "Producto heredado",
  rutaImagen: URL_PRODUCCION,
};

function clasificar(url: string) {
  if (url.includes("prod.public")) return "productiva" as const;
  if (url.includes("dev.public")) return "propia" as const;
  return "externa" as const;
}

function crearDependencias(
  parciales: Partial<DependenciasMaterializacionImagenes> = {},
): DependenciasMaterializacionImagenes {
  return {
    clasificarReferencia: clasificar,
    descargar: vi.fn().mockResolvedValue({
      bytes: JPEG,
      contentTypeDeclarado: "image/jpeg",
    }),
    buscarDestino: vi.fn().mockResolvedValue(null),
    subirDestino: vi.fn().mockImplementation(async (pathname: string) => ({
      pathname,
      url: URL_DESARROLLO,
      contentType: "image/jpeg",
      size: JPEG.byteLength,
    })),
    aplicarCambiosAtomicos: vi.fn().mockResolvedValue(undefined),
    listarStaging: vi.fn().mockResolvedValue([]),
    obtenerRutasReferenciadas: vi.fn().mockResolvedValue(new Set<string>()),
    ...parciales,
  };
}

describe("materialización segura de imágenes heredadas", () => {
  it("usa dry-run por defecto y exige doble confirmación para aplicar", () => {
    expect(resolverModoMaterializacion([])).toBe("dry-run");
    expect(resolverModoMaterializacion(["--dry-run"])).toBe("dry-run");
    expect(() => resolverModoMaterializacion(["--apply"])).toThrow(
      "--apply --confirm-development",
    );
    expect(
      resolverModoMaterializacion(["--apply", "--confirm-development"]),
    ).toBe("apply");
  });

  it("mantiene el dry-run estrictamente sin escrituras", async () => {
    const deps = crearDependencias();
    const resultado = await ejecutarMaterializacionImagenes({
      modo: "dry-run",
      referencias: [referencia],
      dependencias: deps,
    });

    expect(resultado).toMatchObject({
      modo: "dry-run",
      referenciasProductivas: 1,
      cambiosAplicados: false,
      items: [{ estado: "copiar" }],
    });
    expect(deps.subirDestino).not.toHaveBeenCalled();
    expect(deps.aplicarCambiosAtomicos).not.toHaveBeenCalled();
  });

  it("rechaza apply si existen referencias externas o inválidas", async () => {
    const deps = crearDependencias();
    await expect(
      ejecutarMaterializacionImagenes({
        modo: "apply",
        referencias: [
          {
            ...referencia,
            rutaImagen: "https://otro.public.blob.vercel-storage.com/x.jpg",
          },
        ],
        dependencias: deps,
      }),
    ).rejects.toMatchObject({ codigo: "REFERENCIAS_NO_CLASIFICADAS" });
    expect(deps.subirDestino).not.toHaveBeenCalled();
    expect(deps.aplicarCambiosAtomicos).not.toHaveBeenCalled();
  });

  it("sube una sola copia y aplica el cambio condicional al confirmar", async () => {
    const deps = crearDependencias();
    const resultado = await ejecutarMaterializacionImagenes({
      modo: "apply",
      referencias: [referencia],
      dependencias: deps,
    });

    expect(resultado.cambiosAplicados).toBe(true);
    expect(deps.subirDestino).toHaveBeenCalledTimes(1);
    expect(deps.aplicarCambiosAtomicos).toHaveBeenCalledWith([
      expect.objectContaining({
        id: referencia.id,
        rutaAnterior: URL_PRODUCCION,
        rutaNueva: URL_DESARROLLO,
      }),
    ]);
  });

  it("recupera la carrera cuando otra ejecución crea el mismo destino", async () => {
    let pathnameEsperado = "";
    const destino = (): BlobMaterializacion => ({
      pathname: pathnameEsperado,
      url: URL_DESARROLLO,
      contentType: "image/jpeg",
      size: JPEG.byteLength,
    });
    const buscarDestino = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockImplementation(async (pathname: string) => {
        pathnameEsperado = pathname;
        return destino();
      });
    const deps = crearDependencias({
      buscarDestino,
      subirDestino: vi.fn().mockRejectedValue(new Error("ya existe")),
    });

    const resultado = await ejecutarMaterializacionImagenes({
      modo: "apply",
      referencias: [referencia],
      dependencias: deps,
    });

    expect(resultado.items[0]?.estado).toBe("reutilizar");
    expect(deps.aplicarCambiosAtomicos).toHaveBeenCalledTimes(1);
  });

  it("rechaza contenido cuyo tipo real no es una imagen permitida", async () => {
    const deps = crearDependencias({
      descargar: vi.fn().mockResolvedValue({
        bytes: new TextEncoder().encode("no es una imagen"),
        contentTypeDeclarado: "image/jpeg",
      }),
    });

    await expect(
      ejecutarMaterializacionImagenes({
        modo: "dry-run",
        referencias: [referencia],
        dependencias: deps,
      }),
    ).rejects.toMatchObject({
      codigo: "CONTENIDO_INVALIDO",
    });
  });

  it("no considera huérfanos los destinos esperados, recientes o referenciados", async () => {
    const vieja = new Date("2026-01-01T00:00:00Z");
    const reciente = new Date("2026-01-09T23:00:00Z");
    const blob = (pathname: string, url: string, uploadedAt: Date) => ({
      pathname,
      url,
      contentType: "image/jpeg",
      size: JPEG.byteLength,
      uploadedAt,
    });
    const deps = crearDependencias({
      listarStaging: vi
        .fn()
        .mockResolvedValue([
          blob(
            "migraciones/imagenes-heredadas/v1/huerfano.jpg",
            URL_DESARROLLO,
            vieja,
          ),
          blob(
            "migraciones/imagenes-heredadas/v1/reciente.jpg",
            `${URL_DESARROLLO}-2`,
            reciente,
          ),
          blob(
            "migraciones/imagenes-heredadas/v1/referenciado.jpg",
            `${URL_DESARROLLO}-3`,
            vieja,
          ),
        ]),
      obtenerRutasReferenciadas: vi
        .fn()
        .mockResolvedValue(new Set([`${URL_DESARROLLO}-3`])),
    });

    const resultado = await ejecutarMaterializacionImagenes({
      modo: "dry-run",
      referencias: [],
      dependencias: deps,
      ahora: new Date("2026-01-10T00:00:00Z"),
    });

    expect(resultado.posiblesHuerfanos).toEqual([
      expect.objectContaining({
        pathname: "migraciones/imagenes-heredadas/v1/huerfano.jpg",
      }),
    ]);
    expect(deps.subirDestino).not.toHaveBeenCalled();
  });
});
