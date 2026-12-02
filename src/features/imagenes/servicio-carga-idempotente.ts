import type {
  BlobCargaImagen,
  DatosImagen,
  ImagenProductoListado,
} from "@/domain/imagenes";

export type { BlobCargaImagen } from "@/domain/imagenes";

export interface DependenciasCargaImagenIdempotente {
  buscarRegistroPorCarga: () => Promise<ImagenProductoListado | null>;
  buscarRegistroPorRuta: (
    ruta: string,
  ) => Promise<ImagenProductoListado | null>;
  buscarBlobs: () => Promise<BlobCargaImagen[]>;
  subirBlob: () => Promise<BlobCargaImagen>;
  persistir: (
    ruta: string,
    datos: DatosImagen,
  ) => Promise<ImagenProductoListado>;
  eliminarBlob: (ruta: string) => Promise<void>;
  esReferenciaPropia: (ruta: string) => boolean;
}

export type ResultadoCargaImagenIdempotente =
  | {
      exito: true;
      imagen: ImagenProductoListado;
      recuperada: boolean;
    }
  | {
      exito: false;
      codigo: "IDENTIFICADOR_REUTILIZADO" | "PERSISTENCIA";
      limpiezaFallida: boolean;
    };

function coincidePathnameExacto(ruta: string, pathnameEsperado: string) {
  try {
    return new URL(ruta).pathname === `/${pathnameEsperado}`;
  } catch {
    return false;
  }
}

export async function ejecutarCargaImagenIdempotente({
  pathnameEsperado,
  tipoEsperado,
  tamanoEsperado,
  datos,
  dependencias,
}: {
  pathnameEsperado: string;
  tipoEsperado: string;
  tamanoEsperado: number;
  datos: DatosImagen;
  dependencias: DependenciasCargaImagenIdempotente;
}): Promise<ResultadoCargaImagenIdempotente> {
  const registroExistente = await dependencias.buscarRegistroPorCarga();
  if (registroExistente) {
    return dependencias.esReferenciaPropia(registroExistente.rutaImagen) &&
      coincidePathnameExacto(registroExistente.rutaImagen, pathnameEsperado)
      ? { exito: true, imagen: registroExistente, recuperada: true }
      : {
          exito: false,
          codigo: "IDENTIFICADOR_REUTILIZADO",
          limpiezaFallida: false,
        };
  }

  const blobsExistentes = await dependencias.buscarBlobs();
  const blobIncompatible = blobsExistentes.some(
    (blob) => blob.pathname !== pathnameEsperado,
  );
  if (blobIncompatible) {
    return {
      exito: false,
      codigo: "IDENTIFICADOR_REUTILIZADO",
      limpiezaFallida: false,
    };
  }

  let blob = blobsExistentes.find(
    (candidato) => candidato.pathname === pathnameEsperado,
  );
  if (
    blob &&
    (blob.contentType !== tipoEsperado || blob.size !== tamanoEsperado)
  ) {
    return {
      exito: false,
      codigo: "IDENTIFICADOR_REUTILIZADO",
      limpiezaFallida: false,
    };
  }

  const blobCreado = !blob;
  blob ??= await dependencias.subirBlob();

  try {
    const imagen = await dependencias.persistir(blob.url, datos);
    return { exito: true, imagen, recuperada: !blobCreado };
  } catch {
    const recuperada = await dependencias.buscarRegistroPorRuta(blob.url);
    if (recuperada && dependencias.esReferenciaPropia(recuperada.rutaImagen)) {
      return { exito: true, imagen: recuperada, recuperada: true };
    }

    let limpiezaFallida = false;
    try {
      await dependencias.eliminarBlob(blob.url);
    } catch {
      limpiezaFallida = true;
    }

    return {
      exito: false,
      codigo: "PERSISTENCIA",
      limpiezaFallida,
    };
  }
}
