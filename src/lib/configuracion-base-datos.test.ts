import { describe, expect, it } from "vitest";

import { ErrorConfiguracionBaseDatos } from "../domain/identidad-base-datos";
import {
  obtenerConfiguracionBaseDatos,
  obtenerConfiguracionBaseDatosOpcional,
} from "./configuracion-base-datos";

describe("adaptador de configuración de PostgreSQL", () => {
  it("permite herramientas offline cuando no hay variables de base", () => {
    expect(obtenerConfiguracionBaseDatosOpcional({})).toBeNull();
  });

  it("no considera variables ajenas como configuración de base", () => {
    expect(
      obtenerConfiguracionBaseDatosOpcional({ NODE_ENV: "production" }),
    ).toBeNull();
  });

  it("falla de forma cerrada ante una configuración parcial", () => {
    expect(() =>
      obtenerConfiguracionBaseDatosOpcional({
        DATABASE_URL:
          "postgresql://usuario:secreto@ep-example-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require",
      }),
    ).toThrowError(ErrorConfiguracionBaseDatos);
  });

  it("el runtime exige configuración incluso cuando no hay variables", () => {
    expect(() => obtenerConfiguracionBaseDatos({})).toThrowError(
      ErrorConfiguracionBaseDatos,
    );
  });
});
