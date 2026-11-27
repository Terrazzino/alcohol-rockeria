import { describe, expect, it } from "vitest";

import {
  esRutaAdminActiva,
  gruposNavegacionAdmin,
  seccionesNavegacionAdmin,
} from "./navegacion-admin";

describe("esRutaAdminActiva", () => {
  it("activa el dashboard solamente en la raíz administrativa", () => {
    expect(esRutaAdminActiva("/admin", "/admin")).toBe(true);
    expect(esRutaAdminActiva("/admin/productos", "/admin")).toBe(false);
  });

  it("activa una sección en su ruta y en rutas descendientes", () => {
    expect(esRutaAdminActiva("/admin/categorias", "/admin/categorias")).toBe(
      true,
    );
    expect(
      esRutaAdminActiva("/admin/categorias/nueva", "/admin/categorias"),
    ).toBe(true);
  });

  it("no confunde rutas que comparten un prefijo parcial", () => {
    expect(
      esRutaAdminActiva("/admin/productos-archivados", "/admin/productos"),
    ).toBe(false);
  });
});

describe("navegación administrativa", () => {
  it("agrupa los accesos principales en el orden de trabajo", () => {
    expect(gruposNavegacionAdmin.map(({ etiqueta }) => etiqueta)).toEqual([
      "Principal",
      "Catálogo",
      "Gestión",
      "Tienda",
    ]);
    expect(seccionesNavegacionAdmin.map(({ etiqueta }) => etiqueta)).toEqual([
      "Resumen",
      "Productos",
      "Categorías",
      "Temáticas",
      "Precios",
      "Configuración",
    ]);
  });

  it("mantiene imágenes y talles fuera de la navegación principal", () => {
    const rutas = seccionesNavegacionAdmin.map(({ href }) => href);

    expect(rutas).not.toContain("/admin/imagenes");
    expect(rutas).not.toContain("/admin/variantes");
  });
});
