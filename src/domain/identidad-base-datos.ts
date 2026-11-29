const PATRON_ENDPOINT = /^ep-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PATRON_SEGMENTO_HOST = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PATRON_NOMBRE_BASE = /^[A-Za-z0-9_-]+$/;
const PROTOCOLOS_POSTGRESQL = new Set(["postgres:", "postgresql:"]);
const PARAMETROS_CONEXION_ADMITIDOS = new Set(["sslmode", "channel_binding"]);
const MODOS_TLS_ADMITIDOS = new Set(["require", "verify-full"]);

declare const marcaUrlBaseDatosValidada: unique symbol;

export type UrlBaseDatosValidada = string & {
  readonly [marcaUrlBaseDatosValidada]: true;
};

export type CodigoConfiguracionBaseDatos =
  | "VARIABLES_AUSENTES"
  | "VARIABLES_INCOMPLETAS"
  | "IDENTIDAD_INVALIDA"
  | "URL_INVALIDA"
  | "PROTOCOLO_INVALIDO"
  | "CREDENCIALES_AUSENTES"
  | "HOST_INVALIDO"
  | "MODALIDAD_INVALIDA"
  | "ENDPOINT_NO_ESPERADO"
  | "CONEXIONES_CONTRADICTORIAS"
  | "BASE_NO_AUTORIZADA"
  | "PUERTO_INVALIDO"
  | "TLS_INVALIDO"
  | "PARAMETROS_INVALIDOS"
  | "CONTEXTO_INVALIDO"
  | "PRODUCCION_BLOQUEADA";

const MENSAJES: Record<CodigoConfiguracionBaseDatos, string> = {
  VARIABLES_AUSENTES: "Falta la configuración de identidad de PostgreSQL.",
  VARIABLES_INCOMPLETAS:
    "La configuración de identidad de PostgreSQL está incompleta.",
  IDENTIDAD_INVALIDA: "La identidad esperada de PostgreSQL no es válida.",
  URL_INVALIDA: "Una URL de PostgreSQL no es válida.",
  PROTOCOLO_INVALIDO: "El protocolo de PostgreSQL no está permitido.",
  CREDENCIALES_AUSENTES: "La conexión de PostgreSQL no incluye credenciales.",
  HOST_INVALIDO: "El hostname de PostgreSQL no pertenece a Neon.",
  MODALIDAD_INVALIDA:
    "Las conexiones agrupada y directa de PostgreSQL están invertidas o son inválidas.",
  ENDPOINT_NO_ESPERADO:
    "La conexión de PostgreSQL no corresponde al endpoint autorizado.",
  CONEXIONES_CONTRADICTORIAS:
    "DATABASE_URL y DIRECT_URL no corresponden al mismo recurso de Neon.",
  BASE_NO_AUTORIZADA:
    "La conexión de PostgreSQL no corresponde a la base autorizada.",
  PUERTO_INVALIDO: "El puerto de PostgreSQL no está permitido.",
  TLS_INVALIDO: "La conexión de PostgreSQL no exige TLS seguro.",
  PARAMETROS_INVALIDOS:
    "La URL de PostgreSQL contiene parámetros no permitidos o ambiguos.",
  CONTEXTO_INVALIDO:
    "No se pudo determinar de forma segura el entorno de ejecución.",
  PRODUCCION_BLOQUEADA:
    "El acceso al endpoint de producción está bloqueado en este entorno.",
};

export class ErrorConfiguracionBaseDatos extends Error {
  readonly codigo: CodigoConfiguracionBaseDatos;

  constructor(codigo: CodigoConfiguracionBaseDatos) {
    super(MENSAJES[codigo]);
    this.name = "ErrorConfiguracionBaseDatos";
    this.codigo = codigo;
  }
}

export interface EntornoIdentidadBaseDatos {
  DATABASE_URL?: string;
  DIRECT_URL?: string;
  DATABASE_EXPECTED_ENDPOINT_ID?: string;
  DATABASE_EXPECTED_NAME?: string;
  DATABASE_PRODUCTION_ENDPOINT_ID?: string;
  VERCEL?: string;
  VERCEL_ENV?: string;
}

export interface ConfiguracionBaseDatosValidada {
  databaseUrl: UrlBaseDatosValidada;
  directUrl: UrlBaseDatosValidada;
  endpointId: string;
  nombreBase: string;
  region: string;
  proveedor: string;
  contexto: "local" | "development" | "preview" | "production";
}

interface ConexionAnalizada {
  url: UrlBaseDatosValidada;
  endpointId: string;
  region: string;
  proveedor: string;
  nombreBase: string;
  esPooler: boolean;
}

const VARIABLES_IDENTIDAD = [
  "DATABASE_URL",
  "DIRECT_URL",
  "DATABASE_EXPECTED_ENDPOINT_ID",
  "DATABASE_EXPECTED_NAME",
  "DATABASE_PRODUCTION_ENDPOINT_ID",
] as const;

function valorRequerido(
  entorno: EntornoIdentidadBaseDatos,
  variable: (typeof VARIABLES_IDENTIDAD)[number],
) {
  const valor = entorno[variable]?.trim();
  if (!valor) throw new ErrorConfiguracionBaseDatos("VARIABLES_INCOMPLETAS");
  return valor;
}

function validarIdentificadorEndpoint(valor: string) {
  const normalizado = valor.toLowerCase();
  if (valor !== normalizado || !PATRON_ENDPOINT.test(normalizado)) {
    throw new ErrorConfiguracionBaseDatos("IDENTIDAD_INVALIDA");
  }
  return normalizado;
}

function validarNombreBase(valor: string) {
  if (!PATRON_NOMBRE_BASE.test(valor)) {
    throw new ErrorConfiguracionBaseDatos("IDENTIDAD_INVALIDA");
  }
  return valor;
}

function analizarParametros(url: URL) {
  const vistos = new Set<string>();
  for (const [clave] of url.searchParams) {
    if (vistos.has(clave) || !PARAMETROS_CONEXION_ADMITIDOS.has(clave)) {
      throw new ErrorConfiguracionBaseDatos("PARAMETROS_INVALIDOS");
    }
    vistos.add(clave);
  }

  const sslmode = url.searchParams.get("sslmode");
  if (!sslmode || !MODOS_TLS_ADMITIDOS.has(sslmode)) {
    throw new ErrorConfiguracionBaseDatos("TLS_INVALIDO");
  }

  const channelBinding = url.searchParams.get("channel_binding");
  if (channelBinding !== null && channelBinding !== "require") {
    throw new ErrorConfiguracionBaseDatos("TLS_INVALIDO");
  }
}

function decodificarNombreBase(pathname: string) {
  if (
    !pathname.startsWith("/") ||
    pathname === "/" ||
    pathname.slice(1).includes("/") ||
    pathname.includes("\\") ||
    /%2f|%5c/i.test(pathname)
  ) {
    throw new ErrorConfiguracionBaseDatos("BASE_NO_AUTORIZADA");
  }

  try {
    return decodeURIComponent(pathname.slice(1));
  } catch {
    throw new ErrorConfiguracionBaseDatos("BASE_NO_AUTORIZADA");
  }
}

function analizarConexion(
  valor: string,
  modalidadEsperada: "pooler" | "directa",
): ConexionAnalizada {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    throw new ErrorConfiguracionBaseDatos("URL_INVALIDA");
  }

  if (!PROTOCOLOS_POSTGRESQL.has(url.protocol)) {
    throw new ErrorConfiguracionBaseDatos("PROTOCOLO_INVALIDO");
  }
  if (!url.username || !url.password) {
    throw new ErrorConfiguracionBaseDatos("CREDENCIALES_AUSENTES");
  }
  if (url.hash) {
    throw new ErrorConfiguracionBaseDatos("PARAMETROS_INVALIDOS");
  }
  if (url.port && url.port !== "5432") {
    throw new ErrorConfiguracionBaseDatos("PUERTO_INVALIDO");
  }

  const hostname = url.hostname.toLowerCase();
  const segmentos = hostname.split(".");
  if (
    hostname !== url.hostname ||
    segmentos.length !== 5 ||
    segmentos[3] !== "neon" ||
    segmentos[4] !== "tech" ||
    !PATRON_SEGMENTO_HOST.test(segmentos[1]) ||
    !PATRON_SEGMENTO_HOST.test(segmentos[2])
  ) {
    throw new ErrorConfiguracionBaseDatos("HOST_INVALIDO");
  }

  const etiquetaEndpoint = segmentos[0];
  const esPooler = etiquetaEndpoint.endsWith("-pooler");
  const endpointId = esPooler
    ? etiquetaEndpoint.slice(0, -"-pooler".length)
    : etiquetaEndpoint;

  if (!PATRON_ENDPOINT.test(endpointId)) {
    throw new ErrorConfiguracionBaseDatos("HOST_INVALIDO");
  }
  if (
    (modalidadEsperada === "pooler" && !esPooler) ||
    (modalidadEsperada === "directa" && esPooler)
  ) {
    throw new ErrorConfiguracionBaseDatos("MODALIDAD_INVALIDA");
  }

  analizarParametros(url);

  return {
    url: valor as UrlBaseDatosValidada,
    endpointId,
    region: segmentos[1],
    proveedor: segmentos[2],
    nombreBase: decodificarNombreBase(url.pathname),
    esPooler,
  };
}

function resolverContexto(entorno: EntornoIdentidadBaseDatos) {
  const estaEnVercel = entorno.VERCEL === "1";
  const vercelEnv = entorno.VERCEL_ENV?.trim();

  if (!estaEnVercel) {
    if (vercelEnv) {
      throw new ErrorConfiguracionBaseDatos("CONTEXTO_INVALIDO");
    }
    return "local" as const;
  }

  if (
    vercelEnv !== "development" &&
    vercelEnv !== "preview" &&
    vercelEnv !== "production"
  ) {
    throw new ErrorConfiguracionBaseDatos("CONTEXTO_INVALIDO");
  }

  return vercelEnv;
}

export function hayConfiguracionBaseDatos(entorno: EntornoIdentidadBaseDatos) {
  return VARIABLES_IDENTIDAD.some((variable) =>
    Boolean(entorno[variable]?.trim()),
  );
}

export function resolverConfiguracionBaseDatos(
  entorno: EntornoIdentidadBaseDatos,
): ConfiguracionBaseDatosValidada {
  if (!hayConfiguracionBaseDatos(entorno)) {
    throw new ErrorConfiguracionBaseDatos("VARIABLES_AUSENTES");
  }

  const databaseUrl = valorRequerido(entorno, "DATABASE_URL");
  const directUrl = valorRequerido(entorno, "DIRECT_URL");
  const endpointEsperado = validarIdentificadorEndpoint(
    valorRequerido(entorno, "DATABASE_EXPECTED_ENDPOINT_ID"),
  );
  const nombreBaseEsperado = validarNombreBase(
    valorRequerido(entorno, "DATABASE_EXPECTED_NAME"),
  );
  const endpointProduccion = validarIdentificadorEndpoint(
    valorRequerido(entorno, "DATABASE_PRODUCTION_ENDPOINT_ID"),
  );
  const conexionAgrupada = analizarConexion(databaseUrl, "pooler");
  const conexionDirecta = analizarConexion(directUrl, "directa");

  if (
    conexionAgrupada.endpointId !== conexionDirecta.endpointId ||
    conexionAgrupada.region !== conexionDirecta.region ||
    conexionAgrupada.proveedor !== conexionDirecta.proveedor ||
    conexionAgrupada.nombreBase !== conexionDirecta.nombreBase
  ) {
    throw new ErrorConfiguracionBaseDatos("CONEXIONES_CONTRADICTORIAS");
  }
  if (conexionAgrupada.endpointId !== endpointEsperado) {
    throw new ErrorConfiguracionBaseDatos("ENDPOINT_NO_ESPERADO");
  }
  if (conexionAgrupada.nombreBase !== nombreBaseEsperado) {
    throw new ErrorConfiguracionBaseDatos("BASE_NO_AUTORIZADA");
  }

  const contexto = resolverContexto(entorno);
  if (contexto === "production") {
    if (endpointEsperado !== endpointProduccion) {
      throw new ErrorConfiguracionBaseDatos("ENDPOINT_NO_ESPERADO");
    }
  } else if (endpointEsperado === endpointProduccion) {
    throw new ErrorConfiguracionBaseDatos("PRODUCCION_BLOQUEADA");
  }

  return {
    databaseUrl: conexionAgrupada.url,
    directUrl: conexionDirecta.url,
    endpointId: endpointEsperado,
    nombreBase: nombreBaseEsperado,
    region: conexionAgrupada.region,
    proveedor: conexionAgrupada.proveedor,
    contexto,
  };
}
