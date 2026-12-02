import { beforeEach, describe, expect, it, vi } from "vitest";

const { clientePrisma, transaccion } = vi.hoisted(() => {
  const transaccion = {
    imagenProducto: {
      findFirst: vi.fn(),
      delete: vi.fn(),
      update: vi.fn(),
    },
  };
  return {
    transaccion,
    clientePrisma: {
      $transaction: vi.fn(
        async (operacion: (cliente: typeof transaccion) => unknown) =>
          operacion(transaccion),
      ),
    },
  };
});

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ clientePrisma }));

import { eliminarImagen } from "./imagenes";

describe("persistencia de la eliminación individual de imágenes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    transaccion.imagenProducto.delete.mockResolvedValue({});
    transaccion.imagenProducto.update.mockResolvedValue({});
  });

  it("reasigna como principal la siguiente imagen dentro de la transacción", async () => {
    transaccion.imagenProducto.findFirst
      .mockResolvedValueOnce({
        id: "imagen-principal",
        rutaImagen: "https://store/imagen.webp",
        esPrincipal: true,
      })
      .mockResolvedValueOnce({ id: "imagen-siguiente" });

    await eliminarImagen("producto-1", "imagen-principal");

    expect(transaccion.imagenProducto.delete).toHaveBeenCalledWith({
      where: { id: "imagen-principal", productoId: "producto-1" },
    });
    expect(transaccion.imagenProducto.update).toHaveBeenCalledWith({
      where: { id: "imagen-siguiente" },
      data: { esPrincipal: true },
    });
  });

  it("no reasigna principal al eliminar una imagen secundaria", async () => {
    transaccion.imagenProducto.findFirst.mockResolvedValueOnce({
      id: "imagen-secundaria",
      rutaImagen: "https://store/imagen.webp",
      esPrincipal: false,
    });

    await eliminarImagen("producto-1", "imagen-secundaria");

    expect(transaccion.imagenProducto.findFirst).toHaveBeenCalledTimes(1);
    expect(transaccion.imagenProducto.update).not.toHaveBeenCalled();
  });
});
