import {
  resolverContextoEjecucion,
  type ContextoEjecucion,
} from "./contexto-ejecucion";

const PREFIJO_STORE = "store_";
const SUFIJO_HOST_BLOB = ".public.blob.vercel-storage.com";
const PATRON_ID_STORE = /^[A-Za-z0-9-]+$/;
const PATRON_HOST_BLOB = /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/;

export type CodigoConfiguracionBlob =
  | "IDENTIDAD_ESPERADA_AUSENTE"
  | "IDENTIDAD_ESPERADA_INVALIDA"
  | "IDENTIDAD_PRODUCCION_AUSENTE"
  | "IDENTIDAD_PRODUCCION_INVALIDA"
  | "IDENTIDAD_ACTIVA_AUSENTE"
  | "STORE_ID_INVALIDO"
  | "TOKEN_ESTATICO_AUSENTE"
  | "TOKEN_ESTATICO_NO_PERMITIDO"
  | "TOKEN_INVALIDO"
  | "IDENTIDADES_CONTRADICTORIAS"
  | "IDENTIDAD_NO_ESPERADA"
  | "CONTEXTO_INVALIDO"
  | "PRODUCCION_BLOQUEADA"
  | "STORE_PRODUCCION_REQUERIDO";

export type ResultadoIdentidadBlob =
  | ({
      valida: true;
      storeId: string;
      storeIdNormalizado: string;
      hostname: string;
      productionStoreId: string;
      productionHostname: string;
      contexto: ContextoEjecucion;
    } & ({ modo: "token_estatico"; token: string } | { modo: "oidc" }))
  | {
      valida: false;
      codigo: CodigoConfiguracionBlob;
    };

export type ClasificacionReferenciaBlob =
  | { tipo: "propia"; url: string }
  | { tipo: "productiva"; url: string; hostname: string }
  | { tipo: "externa"; url: string; hostname: string }
  | { tipo: "invalida"; motivo: string };

export interface ConfiguracionIdentidadBlob {
  expectedStoreId?: string;
  productionStoreId?: string;
  storeId?: string;
  readWriteToken?: string;
  vercel?: string;
  vercelEnv?: string;
}

interface StoreAnalizado {
  valor: string;
  storeId: string;
  normalizado: string;
}

function analizarStoreId(valor: string | undefined): StoreAnalizado | null {
  const limpio = valor?.trim();
  if (!limpio) return null;
  const normalizado = limpio.startsWith(PREFIJO_STORE)
    ? limpio.slice(PREFIJO_STORE.length)
    : limpio;
  if (!PATRON_ID_STORE.test(normalizado)) return null;
  return {
    valor: limpio,
    storeId: `${PREFIJO_STORE}${normalizado}`,
    normalizado,
  };
}

function extraerStoreIdDelToken(token: string | undefined) {
  const limpio = token?.trim();
  if (!limpio) return { presente: false as const, token: null, storeId: null };
  const coincidencia = /^vercel_blob_rw_([^_]+)_.+$/.exec(limpio);
  const store = coincidencia ? analizarStoreId(coincidencia[1]) : null;
  return {
    presente: true as const,
    token: limpio,
    storeId: store?.storeId ?? null,
  };
}

export function resolverIdentidadBlob(
  configuracion: ConfiguracionIdentidadBlob,
): ResultadoIdentidadBlob {
  const esperadoPresente = Boolean(configuracion.expectedStoreId?.trim());
  if (!esperadoPresente) {
    return { valida: false, codigo: "IDENTIDAD_ESPERADA_AUSENTE" };
  }

  const esperado = analizarStoreId(configuracion.expectedStoreId);
  if (!esperado) {
    return { valida: false, codigo: "IDENTIDAD_ESPERADA_INVALIDA" };
  }

  const produccionPresente = Boolean(configuracion.productionStoreId?.trim());
  if (!produccionPresente) {
    return { valida: false, codigo: "IDENTIDAD_PRODUCCION_AUSENTE" };
  }
  const produccion = analizarStoreId(configuracion.productionStoreId);
  if (!produccion) {
    return { valida: false, codigo: "IDENTIDAD_PRODUCCION_INVALIDA" };
  }

  const storeConfiguradoPresente = Boolean(configuracion.storeId?.trim());
  if (!storeConfiguradoPresente) {
    return { valida: false, codigo: "IDENTIDAD_ACTIVA_AUSENTE" };
  }
  const storeConfigurado = analizarStoreId(configuracion.storeId);
  if (!storeConfigurado) {
    return { valida: false, codigo: "STORE_ID_INVALIDO" };
  }
  if (storeConfigurado.valor !== esperado.valor) {
    return { valida: false, codigo: "IDENTIDAD_NO_ESPERADA" };
  }

  const resultadoContexto = resolverContextoEjecucion({
    vercel: configuracion.vercel,
    vercelEnv: configuracion.vercelEnv,
  });
  if (!resultadoContexto.valido) {
    return { valida: false, codigo: "CONTEXTO_INVALIDO" };
  }
  const { contexto } = resultadoContexto;
  const esProduccion = esperado.valor === produccion.valor;

  if (contexto === "production") {
    if (!esProduccion) {
      return { valida: false, codigo: "STORE_PRODUCCION_REQUERIDO" };
    }
  } else if (esProduccion) {
    return { valida: false, codigo: "PRODUCCION_BLOQUEADA" };
  }

  const token = extraerStoreIdDelToken(configuracion.readWriteToken);
  if (contexto === "local" || contexto === "development") {
    if (!token.presente) {
      return { valida: false, codigo: "TOKEN_ESTATICO_AUSENTE" };
    }
    if (!token.storeId || !token.token) {
      return { valida: false, codigo: "TOKEN_INVALIDO" };
    }
    if (token.storeId !== esperado.storeId) {
      return { valida: false, codigo: "IDENTIDADES_CONTRADICTORIAS" };
    }
    return {
      valida: true,
      storeId: esperado.storeId,
      storeIdNormalizado: esperado.normalizado,
      hostname: `${esperado.normalizado}${SUFIJO_HOST_BLOB}`.toLowerCase(),
      productionStoreId: produccion.storeId,
      productionHostname:
        `${produccion.normalizado}${SUFIJO_HOST_BLOB}`.toLowerCase(),
      contexto,
      modo: "token_estatico",
      token: token.token,
    };
  }

  if (token.presente) {
    return { valida: false, codigo: "TOKEN_ESTATICO_NO_PERMITIDO" };
  }

  return {
    valida: true,
    storeId: esperado.storeId,
    storeIdNormalizado: esperado.normalizado,
    hostname: `${esperado.normalizado}${SUFIJO_HOST_BLOB}`.toLowerCase(),
    productionStoreId: produccion.storeId,
    productionHostname:
      `${produccion.normalizado}${SUFIJO_HOST_BLOB}`.toLowerCase(),
    contexto,
    modo: "oidc",
  };
}

export function clasificarReferenciaBlob(
  referencia: string,
  identidad: Extract<ResultadoIdentidadBlob, { valida: true }>,
): ClasificacionReferenciaBlob {
  let url: URL;
  try {
    url = new URL(referencia);
  } catch {
    return { tipo: "invalida", motivo: "URL_INVALIDA" };
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash
  ) {
    return { tipo: "invalida", motivo: "URL_NO_SEGURA" };
  }

  const hostname = url.hostname.toLowerCase();
  if (!PATRON_HOST_BLOB.test(hostname)) {
    return { tipo: "invalida", motivo: "HOST_NO_ADMITIDO" };
  }

  if (
    url.pathname === "/" ||
    /%2f|%5c/i.test(url.pathname) ||
    url.pathname.includes("\\")
  ) {
    return { tipo: "invalida", motivo: "PATHNAME_INVALIDO" };
  }

  if (hostname === identidad.hostname) {
    return { tipo: "propia", url: url.toString() };
  }
  if (hostname === identidad.productionHostname) {
    return { tipo: "productiva", url: url.toString(), hostname };
  }
  return { tipo: "externa", url: url.toString(), hostname };
}
