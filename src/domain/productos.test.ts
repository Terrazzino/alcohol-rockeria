import { describe, expect, it } from "vitest";

import {
  formatearPrecioArgentino,
  obtenerPublicacionProducto,
  precioACentavos,
  resolverCreacionIdempotente,
  resolverEstadoPersistido,
  validarProducto,
} from "./productos";

const productoValido = {
  nombre: "Remera Metallica",
  slug: "remera-metallica",
  descripcion: "Remera negra estampada",
  precioBase: "25000.50",
  categoriaId: "5feb85d5-e815-4ac8-b670-b1969728667a",
  categoriaNueva: null,
  tematicaId: "e39bbd58-271c-4e9f-8bc2-8ee94255a675",
  tematicaNueva: null,
  publicacion: "PUBLICADO",
  destacado: false,
  orden: "1",
  talles: JSON.stringify([{ id: null, nombre: "XL" }]),
  confirmarEliminacionTallesConDatos: false,
};

describe("precio de producto", () => {
  it("convierte entradas con punto o coma a centavos exactos", () => {
    expect(precioACentavos("25000.50")).toBe(2_500_050);
    expect(precioACentavos("25000,5")).toBe(2_500_050);
  });

  it("formatea pesos argentinos sin decimales innecesarios", () => {
    expect(formatearPrecioArgentino("25000")).toBe("$ 25.000");
    expect(formatearPrecioArgentino("25000.50")).toBe("$ 25.000,50");
  });

  it("rechaza más de dos decimales y entradas no numéricas", () => {
    expect(precioACentavos("10.999")).toBeNull();
    expect(precioACentavos("gratis")).toBeNull();
  });
});

describe("validarProducto", () => {
  it("normaliza precio, temática vacía, orden y talles", () => {
    const resultado = validarProducto({
      ...productoValido,
      precioBase: " 25000,50 ",
      tematicaId: "",
      orden: "",
    });

    expect(resultado).toEqual({
      success: true,
      data: {
        ...productoValido,
        precioBase: "25000.50",
        tematicaId: null,
        orden: null,
        talles: [{ id: null, nombre: "XL" }],
      },
    });
  });

  it("acepta únicamente publicado u oculto en la administración", () => {
    for (const publicacion of ["PUBLICADO", "OCULTO"]) {
      expect(validarProducto({ ...productoValido, publicacion }).success).toBe(
        true,
      );
    }
  });

  it("rechaza precio, referencias, estado y orden inválidos", () => {
    const resultado = validarProducto({
      ...productoValido,
      precioBase: "-1",
      categoriaId: "inexistente",
      tematicaId: "inexistente",
      publicacion: "SIN_STOCK",
      orden: "1.5",
    });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues.map((issue) => issue.path[0])).toEqual(
        expect.arrayContaining([
          "precioBase",
          "categoriaId",
          "tematicaId",
          "publicacion",
          "orden",
        ]),
      );
    }
  });

  it("permite crear clasificaciones nuevas y rechaza alternativas simultáneas", () => {
    expect(
      validarProducto({
        ...productoValido,
        categoriaId: "",
        categoriaNueva: "  Remeras  ",
        tematicaId: "",
        tematicaNueva: " Rosario Central ",
      }).success,
    ).toBe(true);

    expect(
      validarProducto({
        ...productoValido,
        categoriaNueva: "Remeras",
      }).success,
    ).toBe(false);
  });

  it("rechaza talles equivalentes aunque cambien mayúsculas o espacios", () => {
    expect(
      validarProducto({
        ...productoValido,
        talles: JSON.stringify([
          { id: null, nombre: "XL" },
          { id: null, nombre: " xl " },
        ]),
      }).success,
    ).toBe(false);
  });
});

describe("compatibilidad de publicación", () => {
  it("trata SIN_STOCK como publicado sin reescribirlo al editar", () => {
    expect(obtenerPublicacionProducto("SIN_STOCK")).toBe("PUBLICADO");
    expect(resolverEstadoPersistido("PUBLICADO", "SIN_STOCK")).toBe(
      "SIN_STOCK",
    );
    expect(resolverEstadoPersistido("OCULTO", "SIN_STOCK")).toBe("OCULTO");
  });
});

describe("identificador estable de creación", () => {
  it("reutiliza el producto del mismo intento y rechaza otra fotografía de formulario", () => {
    expect(resolverCreacionIdempotente(null, "remera-metallica")).toBe("CREAR");
    expect(
      resolverCreacionIdempotente(
        { slug: "remera-metallica" },
        "remera-metallica",
      ),
    ).toBe("REUTILIZAR");
    expect(
      resolverCreacionIdempotente(
        { slug: "remera-metallica" },
        "otro-producto",
      ),
    ).toBe("CONFLICTO");
  });
});
