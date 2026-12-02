import { describe, expect, it } from "vitest";

import {
  CAMPO_CONFIRMACION_ELIMINACION,
  crearConfirmacionEliminacion,
  tieneConfirmacionEliminacion,
} from "./confirmacion-destructiva";

describe("confirmación explícita de eliminaciones", () => {
  it("acepta únicamente la intención exacta para el recurso", () => {
    const formulario = new FormData();
    formulario.set(
      CAMPO_CONFIRMACION_ELIMINACION,
      crearConfirmacionEliminacion("imagen", "imagen-1"),
    );

    expect(tieneConfirmacionEliminacion(formulario, "imagen", "imagen-1")).toBe(
      true,
    );
    expect(tieneConfirmacionEliminacion(formulario, "imagen", "imagen-2")).toBe(
      false,
    );
    expect(
      tieneConfirmacionEliminacion(formulario, "producto", "imagen-1"),
    ).toBe(false);
  });

  it("rechaza una invocación sin confirmación", () => {
    expect(
      tieneConfirmacionEliminacion(new FormData(), "producto", "producto-1"),
    ).toBe(false);
  });
});
