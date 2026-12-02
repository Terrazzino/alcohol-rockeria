import { describe, expect, it } from "vitest";

import { validarPathnameImagenProducto } from "./pathnames-imagenes";

const PRODUCTO_ID = "11111111-1111-4111-8111-111111111111";
const OTRO_PRODUCTO_ID = "22222222-2222-4222-8222-222222222222";

describe("pathnames eliminables de imágenes de producto", () => {
  it("admite una carga ordinaria del producto exacto", () => {
    expect(
      validarPathnameImagenProducto(
        `/productos/${PRODUCTO_ID}/carga-huella.webp`,
        PRODUCTO_ID,
      ),
    ).toMatchObject({ valido: true, tipo: "ordinario" });
  });

  it("admite una imagen materializada del producto exacto", () => {
    expect(
      validarPathnameImagenProducto(
        `/migraciones/imagenes-heredadas/v1/${PRODUCTO_ID}/imagen-huella.jpg`,
        PRODUCTO_ID,
      ),
    ).toMatchObject({ valido: true, tipo: "materializado" });
  });

  it.each([
    `/temporales/${PRODUCTO_ID}/imagen.webp`,
    `/productos/${PRODUCTO_ID}/subcarpeta/imagen.webp`,
    `/migraciones/imagenes-heredadas/v2/${PRODUCTO_ID}/imagen.webp`,
  ])("bloquea un prefijo o profundidad desconocidos: %s", (pathname) => {
    expect(validarPathnameImagenProducto(pathname, PRODUCTO_ID)).toMatchObject({
      valido: false,
      codigo: "PREFIJO_NO_AUTORIZADO",
    });
  });

  it.each([
    `/productos/${OTRO_PRODUCTO_ID}/imagen.webp`,
    `/migraciones/imagenes-heredadas/v1/${OTRO_PRODUCTO_ID}/imagen.webp`,
  ])("bloquea una referencia de otro producto: %s", (pathname) => {
    expect(validarPathnameImagenProducto(pathname, PRODUCTO_ID)).toEqual({
      valido: false,
      codigo: "OTRO_PRODUCTO",
    });
  });

  it.each([
    `/productos/${PRODUCTO_ID}/../imagen.webp`,
    `/productos/${PRODUCTO_ID}/imagen%2fotra.webp`,
    `/productos/${PRODUCTO_ID}/imagen.exe`,
    `productos/${PRODUCTO_ID}/imagen.webp`,
  ])("bloquea un pathname manipulado: %s", (pathname) => {
    expect(validarPathnameImagenProducto(pathname, PRODUCTO_ID)).toMatchObject({
      valido: false,
    });
  });
});
