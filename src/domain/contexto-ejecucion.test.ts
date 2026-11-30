import { describe, expect, it } from "vitest";

import { resolverContextoEjecucion } from "./contexto-ejecucion";

describe("contexto de ejecución compartido", () => {
  it("reconoce una ejecución local sin variables de Vercel", () => {
    expect(resolverContextoEjecucion({})).toEqual({
      valido: true,
      contexto: "local",
    });
  });

  it.each(["development", "preview", "production"] as const)(
    "reconoce Vercel %s",
    (vercelEnv) => {
      expect(resolverContextoEjecucion({ vercel: "1", vercelEnv })).toEqual({
        valido: true,
        contexto: vercelEnv,
      });
    },
  );

  it.each([
    { vercelEnv: "preview" },
    { vercel: "1" },
    { vercel: "1", vercelEnv: "otro" },
    { vercel: "0", vercelEnv: "development" },
  ])("rechaza un contexto contradictorio: %o", (entorno) => {
    expect(resolverContextoEjecucion(entorno)).toEqual({ valido: false });
  });
});
