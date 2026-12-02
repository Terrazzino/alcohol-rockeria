import { TAMANO_MAXIMO_IMAGEN, TIPOS_IMAGEN_PERMITIDOS } from "./imagenes";

export const PREFIJO_MATERIALIZACION_IMAGENES =
  "migraciones/imagenes-heredadas/v1";
export const ANTIGUEDAD_MINIMA_POSIBLE_HUERFANO_MS = 7 * 24 * 60 * 60 * 1000;

type TipoImagenPermitido = (typeof TIPOS_IMAGEN_PERMITIDOS)[number];

export interface ReferenciaImagenMaterializable {
  id: string;
  productoId: string;
  productoNombre: string;
  rutaImagen: string;
}

export interface ContenidoRemoto {
  bytes: Uint8Array;
  contentTypeDeclarado?: string;
}

export interface BlobMaterializacion {
  pathname: string;
  url: string;
  contentType: string;
  size: number;
  uploadedAt?: Date;
}

export interface CambioReferenciaImagen {
  id: string;
  rutaAnterior: string;
  rutaNueva: string;
}

export type ClasificacionMaterializacion =
  "propia" | "productiva" | "externa" | "invalida";

export interface DependenciasMaterializacionImagenes {
  clasificarReferencia: (url: string) => ClasificacionMaterializacion;
  descargar: (url: string) => Promise<ContenidoRemoto>;
  buscarDestino: (pathname: string) => Promise<BlobMaterializacion | null>;
  subirDestino: (
    pathname: string,
    contenido: Uint8Array,
    contentType: TipoImagenPermitido,
  ) => Promise<BlobMaterializacion>;
  aplicarCambiosAtomicos: (cambios: CambioReferenciaImagen[]) => Promise<void>;
  listarStaging: () => Promise<BlobMaterializacion[]>;
  obtenerRutasReferenciadas: () => Promise<Set<string>>;
}

export interface ItemMaterializacion {
  id: string;
  productoId: string;
  productoNombre: string;
  pathnameDestino: string;
  estado: "copiar" | "reutilizar" | "copiada";
  hash: string;
  rutaAnterior: string;
  rutaNueva: string;
}

export interface PosibleHuerfanoMaterializacion {
  pathname: string;
  url: string;
  uploadedAt: Date;
  motivo: "SIN_REFERENCIA_Y_FUERA_DE_MIGRACION_ACTIVA";
}

export interface ResultadoMaterializacionImagenes {
  modo: "dry-run" | "apply";
  referenciasPropias: number;
  referenciasProductivas: number;
  referenciasExternas: number;
  referenciasInvalidas: number;
  items: ItemMaterializacion[];
  cambiosAplicados: boolean;
  posiblesHuerfanos: PosibleHuerfanoMaterializacion[];
}

export class ErrorMaterializacionImagenes extends Error {
  constructor(
    public readonly codigo:
      | "DESCARGA_INVALIDA"
      | "CONTENIDO_INVALIDO"
      | "DESTINO_INVALIDO"
      | "DESTINO_INCOMPATIBLE"
      | "REFERENCIAS_NO_CLASIFICADAS"
      | "CARGA_NO_CONFIRMADA",
  ) {
    super(
      "La materialización de imágenes no pudo verificarse de forma segura.",
    );
    this.name = "ErrorMaterializacionImagenes";
  }
}

export function resolverModoMaterializacion(argumentos: string[]) {
  const opciones = new Set(argumentos);
  const admitidas = new Set(["--dry-run", "--apply", "--confirm-development"]);
  const desconocidas = [...opciones].filter(
    (argumento) => !admitidas.has(argumento),
  );
  if (desconocidas.length > 0) {
    throw new Error(`Opciones no reconocidas: ${desconocidas.join(", ")}.`);
  }
  if (opciones.has("--dry-run") && opciones.has("--apply")) {
    throw new Error("Elegí --dry-run o --apply, no ambos.");
  }
  if (opciones.has("--confirm-development") && !opciones.has("--apply")) {
    throw new Error("--confirm-development sólo es válido junto con --apply.");
  }
  if (opciones.has("--apply")) {
    if (!opciones.has("--confirm-development")) {
      throw new Error("La ejecución real exige --apply --confirm-development.");
    }
    return "apply" as const;
  }
  return "dry-run" as const;
}

function coincide(bytes: Uint8Array, offset: number, valores: number[]) {
  return valores.every((valor, indice) => bytes[offset + indice] === valor);
}

function textoAscii(bytes: Uint8Array, inicio: number, fin: number) {
  return String.fromCharCode(...bytes.slice(inicio, fin));
}

export function detectarTipoRealImagen(
  bytes: Uint8Array,
): TipoImagenPermitido | null {
  if (coincide(bytes, 0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (coincide(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (
    textoAscii(bytes, 0, 4) === "RIFF" &&
    textoAscii(bytes, 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (textoAscii(bytes, 4, 8) === "ftyp") {
    for (
      let indice = 8;
      indice + 4 <= Math.min(bytes.length, 40);
      indice += 4
    ) {
      const marca = textoAscii(bytes, indice, indice + 4);
      if (marca === "avif" || marca === "avis") return "image/avif";
    }
  }
  return null;
}

function extensionParaTipo(tipo: TipoImagenPermitido) {
  return {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  }[tipo];
}

export async function validarContenidoImagenRemota(contenido: ContenidoRemoto) {
  if (
    contenido.bytes.byteLength <= 0 ||
    contenido.bytes.byteLength > TAMANO_MAXIMO_IMAGEN
  ) {
    throw new ErrorMaterializacionImagenes("CONTENIDO_INVALIDO");
  }

  const tipoReal = detectarTipoRealImagen(contenido.bytes);
  if (!tipoReal) {
    throw new ErrorMaterializacionImagenes("CONTENIDO_INVALIDO");
  }
  const declarado = contenido.contentTypeDeclarado
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (
    declarado &&
    declarado !== "application/octet-stream" &&
    declarado !== tipoReal
  ) {
    throw new ErrorMaterializacionImagenes("CONTENIDO_INVALIDO");
  }

  const digest = await crypto.subtle.digest(
    "SHA-256",
    contenido.bytes as Uint8Array<ArrayBuffer>,
  );
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return { tipoReal, hash, size: contenido.bytes.byteLength };
}

export function crearPathnameMaterializacion(
  referencia: Pick<ReferenciaImagenMaterializable, "id" | "productoId">,
  hash: string,
  tipo: TipoImagenPermitido,
) {
  return `${PREFIJO_MATERIALIZACION_IMAGENES}/${referencia.productoId}/${referencia.id}-${hash}.${extensionParaTipo(tipo)}`;
}

async function validarDestinoExistente(
  destino: BlobMaterializacion,
  pathname: string,
  hashEsperado: string,
  tipoEsperado: TipoImagenPermitido,
  dependencias: DependenciasMaterializacionImagenes,
) {
  if (
    destino.pathname !== pathname ||
    dependencias.clasificarReferencia(destino.url) !== "propia"
  ) {
    throw new ErrorMaterializacionImagenes("DESTINO_INVALIDO");
  }
  const contenido = await dependencias.descargar(destino.url);
  const validado = await validarContenidoImagenRemota(contenido);
  if (
    validado.hash !== hashEsperado ||
    validado.tipoReal !== tipoEsperado ||
    validado.size !== destino.size
  ) {
    throw new ErrorMaterializacionImagenes("DESTINO_INCOMPATIBLE");
  }
  return destino;
}

async function asegurarDestino(
  pathname: string,
  contenido: ContenidoRemoto,
  hash: string,
  tipo: TipoImagenPermitido,
  dependencias: DependenciasMaterializacionImagenes,
) {
  const existente = await dependencias.buscarDestino(pathname);
  if (existente) {
    return {
      blob: await validarDestinoExistente(
        existente,
        pathname,
        hash,
        tipo,
        dependencias,
      ),
      reutilizado: true,
    };
  }

  try {
    const creado = await dependencias.subirDestino(
      pathname,
      contenido.bytes,
      tipo,
    );
    return {
      blob: await validarDestinoExistente(
        creado,
        pathname,
        hash,
        tipo,
        dependencias,
      ),
      reutilizado: false,
    };
  } catch (error) {
    const creadoPorOtraEjecucion = await dependencias.buscarDestino(pathname);
    if (!creadoPorOtraEjecucion) throw error;
    return {
      blob: await validarDestinoExistente(
        creadoPorOtraEjecucion,
        pathname,
        hash,
        tipo,
        dependencias,
      ),
      reutilizado: true,
    };
  }
}

async function detectarPosiblesHuerfanos(
  destinosEsperados: Set<string>,
  dependencias: DependenciasMaterializacionImagenes,
  ahora: Date,
) {
  const [blobs, rutasReferenciadas] = await Promise.all([
    dependencias.listarStaging(),
    dependencias.obtenerRutasReferenciadas(),
  ]);
  const limite = ahora.getTime() - ANTIGUEDAD_MINIMA_POSIBLE_HUERFANO_MS;

  return blobs.flatMap<PosibleHuerfanoMaterializacion>((blob) => {
    if (
      dependencias.clasificarReferencia(blob.url) !== "propia" ||
      !blob.uploadedAt ||
      blob.uploadedAt.getTime() >= limite ||
      destinosEsperados.has(blob.pathname) ||
      rutasReferenciadas.has(blob.url)
    ) {
      return [];
    }
    return [
      {
        pathname: blob.pathname,
        url: blob.url,
        uploadedAt: blob.uploadedAt,
        motivo: "SIN_REFERENCIA_Y_FUERA_DE_MIGRACION_ACTIVA",
      },
    ];
  });
}

export async function ejecutarMaterializacionImagenes({
  modo,
  referencias,
  dependencias,
  ahora = new Date(),
}: {
  modo: "dry-run" | "apply";
  referencias: ReferenciaImagenMaterializable[];
  dependencias: DependenciasMaterializacionImagenes;
  ahora?: Date;
}): Promise<ResultadoMaterializacionImagenes> {
  const conteos = {
    referenciasPropias: 0,
    referenciasProductivas: 0,
    referenciasExternas: 0,
    referenciasInvalidas: 0,
  };
  const productivas: ReferenciaImagenMaterializable[] = [];

  for (const referencia of referencias) {
    const clasificacion = dependencias.clasificarReferencia(
      referencia.rutaImagen,
    );
    if (clasificacion === "propia") conteos.referenciasPropias += 1;
    if (clasificacion === "productiva") {
      conteos.referenciasProductivas += 1;
      productivas.push(referencia);
    }
    if (clasificacion === "externa") conteos.referenciasExternas += 1;
    if (clasificacion === "invalida") conteos.referenciasInvalidas += 1;
  }

  if (
    modo === "apply" &&
    (conteos.referenciasExternas > 0 || conteos.referenciasInvalidas > 0)
  ) {
    throw new ErrorMaterializacionImagenes("REFERENCIAS_NO_CLASIFICADAS");
  }

  const items: ItemMaterializacion[] = [];
  const destinosEsperados = new Set<string>();
  for (const referencia of productivas) {
    const contenido = await dependencias.descargar(referencia.rutaImagen);
    const validado = await validarContenidoImagenRemota(contenido);
    const pathname = crearPathnameMaterializacion(
      referencia,
      validado.hash,
      validado.tipoReal,
    );
    destinosEsperados.add(pathname);
    const existente = await dependencias.buscarDestino(pathname);

    let destino = existente;
    let estado: ItemMaterializacion["estado"] = existente
      ? "reutilizar"
      : "copiar";
    if (existente) {
      await validarDestinoExistente(
        existente,
        pathname,
        validado.hash,
        validado.tipoReal,
        dependencias,
      );
    } else if (modo === "apply") {
      const asegurado = await asegurarDestino(
        pathname,
        contenido,
        validado.hash,
        validado.tipoReal,
        dependencias,
      );
      destino = asegurado.blob;
      estado = asegurado.reutilizado ? "reutilizar" : "copiada";
    }

    const rutaNueva =
      destino?.url ?? `https://destino.invalid/${encodeURIComponent(pathname)}`;
    items.push({
      id: referencia.id,
      productoId: referencia.productoId,
      productoNombre: referencia.productoNombre,
      pathnameDestino: pathname,
      estado,
      hash: validado.hash,
      rutaAnterior: referencia.rutaImagen,
      rutaNueva,
    });
  }

  if (modo === "apply" && items.length > 0) {
    if (
      items.some(({ rutaNueva }) =>
        rutaNueva.startsWith("https://destino.invalid/"),
      )
    ) {
      throw new ErrorMaterializacionImagenes("CARGA_NO_CONFIRMADA");
    }
    await dependencias.aplicarCambiosAtomicos(
      items.map(({ id, rutaAnterior, rutaNueva }) => ({
        id,
        rutaAnterior,
        rutaNueva,
      })),
    );
  }

  const posiblesHuerfanos = await detectarPosiblesHuerfanos(
    destinosEsperados,
    dependencias,
    ahora,
  );
  return {
    modo,
    ...conteos,
    items,
    cambiosAplicados: modo === "apply" && items.length > 0,
    posiblesHuerfanos,
  };
}
