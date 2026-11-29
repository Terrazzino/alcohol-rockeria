import {
  hayConfiguracionBaseDatos,
  resolverConfiguracionBaseDatos,
  type EntornoIdentidadBaseDatos,
} from "../domain/identidad-base-datos";

function seleccionarEntornoBaseDatos(
  entorno: Readonly<Record<string, string | undefined>>,
): EntornoIdentidadBaseDatos {
  return {
    DATABASE_URL: entorno.DATABASE_URL,
    DIRECT_URL: entorno.DIRECT_URL,
    DATABASE_EXPECTED_ENDPOINT_ID: entorno.DATABASE_EXPECTED_ENDPOINT_ID,
    DATABASE_EXPECTED_NAME: entorno.DATABASE_EXPECTED_NAME,
    DATABASE_PRODUCTION_ENDPOINT_ID: entorno.DATABASE_PRODUCTION_ENDPOINT_ID,
    VERCEL: entorno.VERCEL,
    VERCEL_ENV: entorno.VERCEL_ENV,
  };
}

export function obtenerConfiguracionBaseDatos(
  entorno: Readonly<Record<string, string | undefined>> = process.env,
) {
  return resolverConfiguracionBaseDatos(seleccionarEntornoBaseDatos(entorno));
}

export function obtenerConfiguracionBaseDatosOpcional(
  entorno: Readonly<Record<string, string | undefined>> = process.env,
) {
  const seleccion = seleccionarEntornoBaseDatos(entorno);
  return hayConfiguracionBaseDatos(seleccion)
    ? resolverConfiguracionBaseDatos(seleccion)
    : null;
}
