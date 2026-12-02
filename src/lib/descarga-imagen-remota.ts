import { TAMANO_MAXIMO_IMAGEN } from "../domain/imagenes";
import {
  ErrorMaterializacionImagenes,
  type ClasificacionMaterializacion,
  type ContenidoRemoto,
} from "../domain/materializacion-imagenes";

export const TIEMPO_MAXIMO_DESCARGA_IMAGEN_MS = 10_000;

export async function descargarImagenPublicaConLimites({
  url,
  clasificar,
  fetchImpl = fetch,
  timeoutMs = TIEMPO_MAXIMO_DESCARGA_IMAGEN_MS,
}: {
  url: string;
  clasificar: (url: string) => ClasificacionMaterializacion;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<ContenidoRemoto> {
  const origen = clasificar(url);
  if (origen !== "propia" && origen !== "productiva") {
    throw new ErrorMaterializacionImagenes("DESCARGA_INVALIDA");
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);
  try {
    const respuesta = await fetchImpl(url, {
      redirect: "error",
      signal: controlador.signal,
      headers: { accept: "image/avif,image/webp,image/png,image/jpeg" },
    });
    if (!respuesta.ok || respuesta.url !== url || !respuesta.body) {
      throw new ErrorMaterializacionImagenes("DESCARGA_INVALIDA");
    }
    const longitudDeclarada = Number(respuesta.headers.get("content-length"));
    if (
      Number.isFinite(longitudDeclarada) &&
      longitudDeclarada > TAMANO_MAXIMO_IMAGEN
    ) {
      throw new ErrorMaterializacionImagenes("CONTENIDO_INVALIDO");
    }

    const lector = respuesta.body.getReader();
    const fragmentos: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await lector.read();
      if (done) break;
      total += value.byteLength;
      if (total > TAMANO_MAXIMO_IMAGEN) {
        await lector.cancel();
        throw new ErrorMaterializacionImagenes("CONTENIDO_INVALIDO");
      }
      fragmentos.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const fragmento of fragmentos) {
      bytes.set(fragmento, offset);
      offset += fragmento.byteLength;
    }
    return {
      bytes,
      contentTypeDeclarado: respuesta.headers.get("content-type") ?? undefined,
    };
  } finally {
    clearTimeout(temporizador);
  }
}
