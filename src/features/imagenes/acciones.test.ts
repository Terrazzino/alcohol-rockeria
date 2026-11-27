import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  exigirAdministradorActivo,
  calcularHuellaArchivo,
  eliminarImagen,
  eliminarImagenAlmacenada,
} = vi.hoisted(() => ({
  exigirAdministradorActivo: vi.fn(),
  calcularHuellaArchivo: vi.fn(),
  eliminarImagen: vi.fn(),
  eliminarImagenAlmacenada: vi.fn(),
}));

vi.mock("@/generated/prisma/client", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
}));
vi.mock("@/domain/imagenes", () => ({
  mapearErroresImagen: vi.fn(),
  validarArchivoImagen: vi.fn(),
  validarDatosImagen: vi.fn(),
}));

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
}));
vi.mock("@/lib/almacenamiento-imagenes", () => ({
  buscarBlobsCargaImagen: vi.fn(),
  calcularHuellaArchivo,
  crearPathnameCargaImagen: vi.fn(),
  eliminarImagenAlmacenada,
  eliminarImagenPropiaAlmacenada: vi.fn(),
  subirImagenProducto: vi.fn(),
  subirImagenProductoIdempotente: vi.fn(),
}));
vi.mock("@/features/imagenes/servicio-carga-idempotente", () => ({
  ejecutarCargaImagenIdempotente: vi.fn(),
}));

import { accionEliminarImagen, accionSubirImagenIntegrada } from "./acciones";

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

  beforeEach(() => {
    vi.clearAllMocks();
    exigirAdministradorActivo.mockResolvedValue(undefined);
    eliminarImagen.mockResolvedValue({
      rutaImagen:
        "https://abc123.public.blob.vercel-storage.com/productos/imagen.webp",
    });
  });

  it("informa la eliminación física de una imagen propia", async () => {
    eliminarImagenAlmacenada.mockResolvedValue({ estado: "eliminada" });

    await expect(
      accionEliminarImagen(productoId, imagenId, {}),
    ).resolves.toEqual({ exito: true, mensaje: "Imagen eliminada." });
  });

  it("informa la desvinculación sin afirmar que borró un archivo externo", async () => {
    eliminarImagenAlmacenada.mockResolvedValue({
      estado: "referencia_externa",
    });

    await expect(
      accionEliminarImagen(productoId, imagenId, {}),
    ).resolves.toMatchObject({
      exito: true,
      mensaje: expect.stringContaining("otro almacenamiento"),
    });
  });
});
