import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  eliminarProducto,
  eliminarImagenesAlmacenadas,
  exigirAdministradorActivo,
  obtenerRutasImagenReferenciadas,
} = vi.hoisted(() => ({
  eliminarProducto: vi.fn(),
  eliminarImagenesAlmacenadas: vi.fn(),
  exigirAdministradorActivo: vi.fn(),
  obtenerRutasImagenReferenciadas: vi.fn(),
}));

vi.mock("@/generated/prisma/client", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
}));
vi.mock(
  "@/domain/confirmacion-destructiva",
  async () => import("../../domain/confirmacion-destructiva"),
);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/autenticacion/sesion", () => ({
  exigirAdministradorActivo,
}));
vi.mock("@/data/productos", () => ({
  actualizarProducto: vi.fn(),
  cambiarDestacadoProducto: vi.fn(),
  cambiarEstadoProducto: vi.fn(),
  crearProducto: vi.fn(),
  eliminarProducto,
  ErrorGuardadoProducto: class extends Error {},
}));
vi.mock("@/data/imagenes", () => ({
  obtenerRutasImagenReferenciadas,
}));
vi.mock("@/domain/productos", () => ({
  ESTADOS_PUBLICACION_PRODUCTO: ["PUBLICADO", "OCULTO"],
  mapearErroresProducto: vi.fn(),
  resolverEstadoPersistido: vi.fn(),
  validarProducto: vi.fn(),
}));
vi.mock("@/lib/almacenamiento-imagenes", () => ({
  eliminarImagenesAlmacenadas,
}));

import { accionEliminarProducto } from "./acciones";
import {
  CAMPO_CONFIRMACION_ELIMINACION,
  crearConfirmacionEliminacion,
} from "@/domain/confirmacion-destructiva";

describe("eliminación aislada de productos", () => {
  const productoId = "11111111-1111-4111-8111-111111111111";

  function formularioConfirmado() {
    const formulario = new FormData();
    formulario.set(
      CAMPO_CONFIRMACION_ELIMINACION,
      crearConfirmacionEliminacion("producto", productoId),
    );
    return formulario;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    exigirAdministradorActivo.mockResolvedValue(undefined);
    obtenerRutasImagenReferenciadas.mockResolvedValue(new Set());
    eliminarProducto.mockResolvedValue([
      "https://dev.public.blob.vercel-storage.com/propia.webp",
      "https://prod.public.blob.vercel-storage.com/heredada.webp",
    ]);
    eliminarImagenesAlmacenadas.mockResolvedValue({
      eliminadas: 1,
      referenciasProductivas: 1,
      referenciasExternas: 0,
      referenciasCompartidas: 0,
      pathnamesNoAutorizados: 0,
      referenciasOtroProducto: 0,
      urlsInvalidas: 0,
      configuracionesInvalidas: 0,
      fallidas: 0,
    });
  });

  it("advierte que las referencias productivas se desvinculan sin borrar sus archivos", async () => {
    const resultado = await accionEliminarProducto(
      productoId,
      {},
      formularioConfirmado(),
    );

    expect(eliminarImagenesAlmacenadas).toHaveBeenCalledTimes(1);
    expect(resultado).toMatchObject({
      exito: true,
      mensaje: expect.stringContaining("Producción"),
    });
  });

  it("rechaza una invocación sin confirmación explícita", async () => {
    await expect(
      accionEliminarProducto(productoId, {}, new FormData()),
    ).resolves.toEqual({
      mensaje: "Confirmá explícitamente la eliminación del producto.",
    });
    expect(eliminarProducto).not.toHaveBeenCalled();
  });

  it("mantiene la autorización antes de una eliminación confirmada", async () => {
    exigirAdministradorActivo.mockRejectedValue(new Error("No autorizado"));

    await expect(
      accionEliminarProducto(productoId, {}, formularioConfirmado()),
    ).rejects.toThrow("No autorizado");
    expect(eliminarProducto).not.toHaveBeenCalled();
  });

  it("no intenta limpiar Blob cuando PostgreSQL falla antes de eliminar", async () => {
    eliminarProducto.mockRejectedValue(new Error("PostgreSQL"));

    await expect(
      accionEliminarProducto(productoId, {}, formularioConfirmado()),
    ).resolves.toEqual({ mensaje: "No se pudo eliminar el producto." });
    expect(eliminarImagenesAlmacenadas).not.toHaveBeenCalled();
  });

  it("elimina un producto sin imágenes sin invocar borrados Blob", async () => {
    eliminarProducto.mockResolvedValue([]);
    eliminarImagenesAlmacenadas.mockResolvedValue({
      eliminadas: 0,
      referenciasProductivas: 0,
      referenciasExternas: 0,
      referenciasCompartidas: 0,
      pathnamesNoAutorizados: 0,
      referenciasOtroProducto: 0,
      urlsInvalidas: 0,
      configuracionesInvalidas: 0,
      fallidas: 0,
    });

    await expect(
      accionEliminarProducto(productoId, {}, formularioConfirmado()),
    ).resolves.toMatchObject({ exito: true, mensaje: "Producto eliminado." });
    expect(eliminarImagenesAlmacenadas).toHaveBeenCalledWith([]);
  });

  it("pasa todas las imágenes del producto a una limpieza controlada", async () => {
    const rutas = [
      "https://dev.public.blob.vercel-storage.com/uno.webp",
      "https://dev.public.blob.vercel-storage.com/dos.webp",
    ];
    eliminarProducto.mockResolvedValue(rutas);
    eliminarImagenesAlmacenadas.mockResolvedValue({
      eliminadas: 2,
      referenciasProductivas: 0,
      referenciasExternas: 0,
      referenciasCompartidas: 0,
      pathnamesNoAutorizados: 0,
      referenciasOtroProducto: 0,
      urlsInvalidas: 0,
      configuracionesInvalidas: 0,
      fallidas: 0,
    });

    await accionEliminarProducto(productoId, {}, formularioConfirmado());

    expect(eliminarImagenesAlmacenadas).toHaveBeenCalledWith(
      rutas.map((rutaImagen) => ({
        rutaImagen,
        productoId,
        referenciadaPorOtroRegistro: false,
      })),
    );
  });

  it("informa fallos parciales después de eliminar el producto", async () => {
    eliminarImagenesAlmacenadas.mockResolvedValue({
      eliminadas: 1,
      referenciasProductivas: 0,
      referenciasExternas: 0,
      referenciasCompartidas: 0,
      pathnamesNoAutorizados: 0,
      referenciasOtroProducto: 0,
      urlsInvalidas: 0,
      configuracionesInvalidas: 0,
      fallidas: 1,
    });

    await expect(
      accionEliminarProducto(productoId, {}, formularioConfirmado()),
    ).resolves.toMatchObject({
      exito: true,
      mensaje: expect.stringContaining("no pudieron limpiarse"),
    });
  });
});
