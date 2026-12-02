import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  exigirAdministradorActivo,
  calcularHuellaArchivo,
  eliminarImagen,
  eliminarImagenAlmacenada,
  obtenerRutasImagenReferenciadas,
} = vi.hoisted(() => ({
  exigirAdministradorActivo: vi.fn(),
  calcularHuellaArchivo: vi.fn(),
  eliminarImagen: vi.fn(),
  eliminarImagenAlmacenada: vi.fn(),
  obtenerRutasImagenReferenciadas: vi.fn(),
}));

vi.mock("@/generated/prisma/client", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
}));
vi.mock("@/domain/imagenes", () => ({
  mapearErroresImagen: vi.fn(),
  validarArchivoImagen: vi.fn(),
  validarDatosImagen: vi.fn(),
}));
vi.mock("@/domain/identidad-blob", () => ({
  clasificarReferenciaBlob: vi.fn(),
}));
vi.mock(
  "@/domain/confirmacion-destructiva",
  async () => import("../../domain/confirmacion-destructiva"),
);

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/features/autenticacion/sesion", () => ({
  exigirAdministradorActivo,
}));
vi.mock("@/data/imagenes", () => ({
  actualizarImagen: vi.fn(),
  crearImagen: vi.fn(),
  definirImagenPrincipal: vi.fn(),
  eliminarImagen,
  obtenerImagenPorCarga: vi.fn(),
  obtenerImagenPorId: vi.fn(),
  obtenerImagenPorRuta: vi.fn(),
  obtenerProductoParaImagenes: vi.fn(),
  obtenerRutasImagenReferenciadas,
}));
vi.mock("@/lib/almacenamiento-imagenes", () => ({
  buscarBlobsCargaImagen: vi.fn(),
  calcularHuellaArchivo,
  crearPathnameCargaImagen: vi.fn(),
  eliminarImagenAlmacenada,
  eliminarImagenPropiaAlmacenada: vi.fn(),
  resolverIdentidadBlobActiva: vi.fn(),
  subirImagenProducto: vi.fn(),
  subirImagenProductoIdempotente: vi.fn(),
}));
vi.mock("@/features/imagenes/servicio-carga-idempotente", () => ({
  ejecutarCargaImagenIdempotente: vi.fn(),
}));

import { accionEliminarImagen, accionSubirImagenIntegrada } from "./acciones";
import {
  CAMPO_CONFIRMACION_ELIMINACION,
  crearConfirmacionEliminacion,
} from "@/domain/confirmacion-destructiva";

describe("autorización de la carga integrada", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    exigirAdministradorActivo.mockResolvedValue(undefined);
  });

  it("detiene la carga antes de leer o subir archivos si no hay administrador activo", async () => {
    exigirAdministradorActivo.mockRejectedValue(new Error("No autorizado"));
    const formulario = new FormData();

    await expect(
      accionSubirImagenIntegrada(
        "11111111-1111-4111-8111-111111111111",
        "22222222-2222-4222-8222-222222222222",
        formulario,
      ),
    ).rejects.toThrow("No autorizado");
    expect(calcularHuellaArchivo).not.toHaveBeenCalled();
  });
});

describe("eliminación administrativa aislada", () => {
  const productoId = "11111111-1111-4111-8111-111111111111";
  const imagenId = "22222222-2222-4222-8222-222222222222";

  function formularioConfirmado() {
    const formulario = new FormData();
    formulario.set(
      CAMPO_CONFIRMACION_ELIMINACION,
      crearConfirmacionEliminacion("imagen", imagenId),
    );
    return formulario;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    exigirAdministradorActivo.mockResolvedValue(undefined);
    eliminarImagen.mockResolvedValue({
      rutaImagen:
        "https://abc123.public.blob.vercel-storage.com/productos/imagen.webp",
    });
    obtenerRutasImagenReferenciadas.mockResolvedValue(new Set());
  });

  it("informa la eliminación física de una imagen propia", async () => {
    eliminarImagenAlmacenada.mockResolvedValue({ estado: "eliminada" });

    await expect(
      accionEliminarImagen(productoId, imagenId, {}, formularioConfirmado()),
    ).resolves.toEqual({ exito: true, mensaje: "Imagen eliminada." });
  });

  it("informa la desvinculación sin afirmar que borró un archivo externo", async () => {
    eliminarImagenAlmacenada.mockResolvedValue({
      estado: "referencia_externa",
    });

    await expect(
      accionEliminarImagen(productoId, imagenId, {}, formularioConfirmado()),
    ).resolves.toMatchObject({
      exito: true,
      mensaje: expect.stringContaining("otro almacenamiento"),
    });
  });

  it("rechaza la invocación sin confirmación antes de eliminar", async () => {
    await expect(
      accionEliminarImagen(productoId, imagenId, {}, new FormData()),
    ).resolves.toEqual({
      mensaje: "Confirmá explícitamente la eliminación de la imagen.",
    });
    expect(eliminarImagen).not.toHaveBeenCalled();
    expect(eliminarImagenAlmacenada).not.toHaveBeenCalled();
  });

  it("mantiene la autorización antes de una eliminación confirmada", async () => {
    exigirAdministradorActivo.mockRejectedValue(new Error("No autorizado"));

    await expect(
      accionEliminarImagen(productoId, imagenId, {}, formularioConfirmado()),
    ).rejects.toThrow("No autorizado");
    expect(eliminarImagen).not.toHaveBeenCalled();
  });

  it("no intenta Blob si PostgreSQL falla antes de eliminar", async () => {
    eliminarImagen.mockRejectedValue(new Error("PostgreSQL"));

    await expect(
      accionEliminarImagen(productoId, imagenId, {}, formularioConfirmado()),
    ).resolves.toEqual({ mensaje: "No se pudo eliminar la imagen." });
    expect(eliminarImagenAlmacenada).not.toHaveBeenCalled();
  });

  it("informa el fallo Blob después de confirmar PostgreSQL", async () => {
    eliminarImagenAlmacenada.mockRejectedValue(new Error("Blob"));

    await expect(
      accionEliminarImagen(productoId, imagenId, {}, formularioConfirmado()),
    ).resolves.toMatchObject({
      exito: true,
      mensaje: expect.stringContaining("remoto no pudo limpiarse"),
    });
  });

  it("advierte una referencia productiva sin afirmar que eliminó el archivo", async () => {
    eliminarImagenAlmacenada.mockResolvedValue({
      estado: "referencia_productiva",
    });

    await expect(
      accionEliminarImagen(productoId, imagenId, {}, formularioConfirmado()),
    ).resolves.toMatchObject({
      exito: true,
      mensaje: expect.stringContaining("Producción no fue eliminado"),
    });
  });
});
