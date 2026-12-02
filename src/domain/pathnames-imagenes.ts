const PATRON_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PATRON_ARCHIVO_IMAGEN =
  /^[A-Za-z0-9][A-Za-z0-9._-]{0,511}\.(?:avif|jpe?g|png|webp)$/i;

export type TipoPathnameImagenProducto = "ordinario" | "materializado";

export type ResultadoPathnameImagenProducto =
  | { valido: true; tipo: TipoPathnameImagenProducto; pathname: string }
  | {
      valido: false;
      codigo:
        | "PRODUCTO_INVALIDO"
        | "PATHNAME_INVALIDO"
        | "PREFIJO_NO_AUTORIZADO"
        | "OTRO_PRODUCTO";
    };

function archivoValido(archivo: string) {
  return (
    PATRON_ARCHIVO_IMAGEN.test(archivo) &&
    !archivo.includes("..") &&
    !archivo.includes("%")
  );
}

export function validarPathnameImagenProducto(
  pathname: string,
  productoId: string,
): ResultadoPathnameImagenProducto {
  if (!PATRON_UUID.test(productoId)) {
    return { valido: false, codigo: "PRODUCTO_INVALIDO" };
  }
  if (
    !pathname.startsWith("/") ||
    pathname.includes("\\") ||
    pathname.includes("%") ||
    pathname.includes("//")
  ) {
    return { valido: false, codigo: "PATHNAME_INVALIDO" };
  }

  const segmentos = pathname.slice(1).split("/");
  let tipo: TipoPathnameImagenProducto | null = null;
  let productoEnRuta: string | null = null;
  let archivo: string | null = null;

  if (segmentos.length === 3 && segmentos[0] === "productos") {
    tipo = "ordinario";
    productoEnRuta = segmentos[1] ?? null;
    archivo = segmentos[2] ?? null;
  } else if (
    segmentos.length === 5 &&
    segmentos[0] === "migraciones" &&
    segmentos[1] === "imagenes-heredadas" &&
    segmentos[2] === "v1"
  ) {
    tipo = "materializado";
    productoEnRuta = segmentos[3] ?? null;
    archivo = segmentos[4] ?? null;
  } else {
    return { valido: false, codigo: "PREFIJO_NO_AUTORIZADO" };
  }

  if (productoEnRuta?.toLowerCase() !== productoId.toLowerCase()) {
    return { valido: false, codigo: "OTRO_PRODUCTO" };
  }
  if (!archivo || !archivoValido(archivo)) {
    return { valido: false, codigo: "PATHNAME_INVALIDO" };
  }

  return { valido: true, tipo, pathname };
}
