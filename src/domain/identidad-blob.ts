const PREFIJO_STORE = "store_";
const SUFIJO_HOST_BLOB = ".public.blob.vercel-storage.com";
const PATRON_ID_STORE = /^[A-Za-z0-9-]+$/;
const PATRON_HOST_BLOB = /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/;

export type CodigoConfiguracionBlob =
  | "IDENTIDAD_ESPERADA_AUSENTE"
  | "IDENTIDAD_ESPERADA_INVALIDA"
  | "IDENTIDAD_ACTIVA_AUSENTE"
  | "STORE_ID_INVALIDO"
  | "TOKEN_INVALIDO"
  | "IDENTIDADES_CONTRADICTORIAS"
  | "IDENTIDAD_NO_ESPERADA";

export type ResultadoIdentidadBlob =
  | {
      valida: true;
      storeId: string;
      storeIdNormalizado: string;
      hostname: string;
    }
  | {
      valida: false;
      codigo: CodigoConfiguracionBlob;
    };

export type ClasificacionReferenciaBlob =
  | { tipo: "propia"; url: string }
  | { tipo: "externa"; url: string; hostname: string }
  | { tipo: "invalida"; motivo: string };

export interface ConfiguracionIdentidadBlob {
  expectedStoreId?: string;
  storeId?: string;
  readWriteToken?: string;
}

function normalizarStoreId(valor: string | undefined) {
  const limpio = valor?.trim();
  if (!limpio) return null;
  const normalizado = limpio.startsWith(PREFIJO_STORE)
    ? limpio.slice(PREFIJO_STORE.length)
    : limpio;
  return PATRON_ID_STORE.test(normalizado) ? normalizado : null;
}

function extraerStoreIdDelToken(token: string | undefined) {
  const limpio = token?.trim();
  if (!limpio) return { presente: false as const, storeId: null };
  const coincidencia = /^vercel_blob_rw_([^_]+)_.+$/.exec(limpio);
  return {
    presente: true as const,
    storeId: coincidencia ? normalizarStoreId(coincidencia[1]) : null,
  };
}

export function resolverIdentidadBlob(
  configuracion: ConfiguracionIdentidadBlob,
): ResultadoIdentidadBlob {
  const esperadoPresente = Boolean(configuracion.expectedStoreId?.trim());
  if (!esperadoPresente) {
    return { valida: false, codigo: "IDENTIDAD_ESPERADA_AUSENTE" };
  }

  const esperado = normalizarStoreId(configuracion.expectedStoreId);
  if (!esperado) {
    return { valida: false, codigo: "IDENTIDAD_ESPERADA_INVALIDA" };
  }

  const storeConfiguradoPresente = Boolean(configuracion.storeId?.trim());
  const storeConfigurado = normalizarStoreId(configuracion.storeId);
  if (storeConfiguradoPresente && !storeConfigurado) {
    return { valida: false, codigo: "STORE_ID_INVALIDO" };
  }

  const token = extraerStoreIdDelToken(configuracion.readWriteToken);
  if (token.presente && !token.storeId) {
    return { valida: false, codigo: "TOKEN_INVALIDO" };
  }

  if (!storeConfigurado && !token.storeId) {
    return { valida: false, codigo: "IDENTIDAD_ACTIVA_AUSENTE" };
  }

  if (storeConfigurado && token.storeId && storeConfigurado !== token.storeId) {
    return { valida: false, codigo: "IDENTIDADES_CONTRADICTORIAS" };
  }

  const identidadesActivas = [storeConfigurado, token.storeId].filter(
    (valor): valor is string => Boolean(valor),
  );
  if (identidadesActivas.some((valor) => valor !== esperado)) {
    return { valida: false, codigo: "IDENTIDAD_NO_ESPERADA" };
  }

  return {
    valida: true,
    storeId: `${PREFIJO_STORE}${esperado}`,
    storeIdNormalizado: esperado,
    hostname: `${esperado}${SUFIJO_HOST_BLOB}`.toLowerCase(),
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

  return hostname === identidad.hostname
    ? { tipo: "propia", url: url.toString() }
    : { tipo: "externa", url: url.toString(), hostname };
}
