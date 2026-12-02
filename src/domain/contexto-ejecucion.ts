export type ContextoEjecucion =
  "local" | "development" | "preview" | "production";

export type ResultadoContextoEjecucion =
  { valido: true; contexto: ContextoEjecucion } | { valido: false };

export function resolverContextoEjecucion({
  vercel,
  vercelEnv,
}: {
  vercel?: string;
  vercelEnv?: string;
}): ResultadoContextoEjecucion {
  const estaEnVercel = vercel === "1";
  const entorno = vercelEnv?.trim();

  if (!estaEnVercel) {
    return entorno ? { valido: false } : { valido: true, contexto: "local" };
  }

  if (
    entorno !== "development" &&
    entorno !== "preview" &&
    entorno !== "production"
  ) {
    return { valido: false };
  }

  return { valido: true, contexto: entorno };
}
