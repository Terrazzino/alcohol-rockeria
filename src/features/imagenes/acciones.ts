"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  actualizarImagen,
  crearImagen,
  definirImagenPrincipal,
  eliminarImagen,
  obtenerImagenPorCarga,
  obtenerImagenPorId,
  obtenerImagenPorRuta,
  obtenerProductoParaImagenes,
  obtenerRutasImagenReferenciadas,
} from "@/data/imagenes";
import { tieneConfirmacionEliminacion } from "@/domain/confirmacion-destructiva";
import { clasificarReferenciaBlob } from "@/domain/identidad-blob";
import {
  mapearErroresImagen,
  validarArchivoImagen,
  validarDatosImagen,
  type ErroresImagen,
} from "@/domain/imagenes";
import { exigirAdministradorActivo } from "@/features/autenticacion/sesion";
import {
  buscarBlobsCargaImagen,
  calcularHuellaArchivo,
  crearPathnameCargaImagen,
  eliminarImagenAlmacenada,
  eliminarImagenPropiaAlmacenada,
  resolverIdentidadBlobActiva,
  subirImagenProducto,
  subirImagenProductoIdempotente,
} from "@/lib/almacenamiento-imagenes";
import { ejecutarCargaImagenIdempotente } from "@/features/imagenes/servicio-carga-idempotente";

export interface EstadoFormularioImagen {
  mensaje?: string;
  errores?: ErroresImagen;
}

export interface EstadoAccionImagen {
  exito?: boolean;
  mensaje?: string;
}

export interface ResultadoCargaImagenIntegrada {
  exito: boolean;
  mensaje: string;
  imagen?: {
    id: string;
    rutaImagen: string;
    textoAlternativo: string;
    orden: number;
    esPrincipal: boolean;
  };
  recuperada?: boolean;
}

const esquemaId = z.uuid();

function leerDatos(formulario: FormData) {
  return {
    textoAlternativo: formulario.get("textoAlternativo"),
    orden: formulario.get("orden"),
    esPrincipal: formulario.get("esPrincipal") === "on",
  };
}

function esErrorPrisma(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

function revalidarImagenes(productoId: string) {
  revalidatePath(`/admin/productos/${productoId}/imagenes`);
  revalidatePath("/admin/imagenes");
  revalidatePath("/admin/productos");
}

async function verificarContexto(productoId: string, imagenId?: string) {
  const producto = await obtenerProductoParaImagenes(productoId);
  if (!producto) return "El producto ya no existe.";

  if (imagenId) {
    const imagen = await obtenerImagenPorId(productoId, imagenId);
    if (!imagen) return "La imagen no existe o no pertenece al producto.";
  }

  return null;
}

function mensajeErrorPersistencia(error: unknown) {
  if (esErrorPrisma(error) && error.code === "P2002") {
    return "No se pudo guardar la imagen porque la referencia ya existe.";
  }
  if (esErrorPrisma(error) && error.code === "P2003") {
    return "El producto ya no existe.";
  }
  if (esErrorPrisma(error) && error.code === "P2025") {
    return "La imagen ya no existe.";
  }

  console.error("Error al persistir la imagen", error);
  return "No se pudo guardar la imagen. Intentá nuevamente.";
}

export async function accionSubirImagen(
  productoId: string,
  _estadoAnterior: EstadoFormularioImagen,
  formulario: FormData,
): Promise<EstadoFormularioImagen> {
  await exigirAdministradorActivo();

  if (!esquemaId.safeParse(productoId).success) {
    return { mensaje: "El identificador del producto no es válido." };
  }

  const resultadoDatos = validarDatosImagen(leerDatos(formulario));
  const archivo = formulario.get("archivo");
  const errores = resultadoDatos.success
    ? {}
    : mapearErroresImagen(resultadoDatos.error);

  if (!(archivo instanceof File)) {
    errores.archivo = "Seleccioná una imagen.";
  } else {
    const errorArchivo = validarArchivoImagen(archivo);
    if (errorArchivo) errores.archivo = errorArchivo;
  }

  if (
    !resultadoDatos.success ||
    errores.archivo ||
    !(archivo instanceof File)
  ) {
    return { mensaje: "Revisá los campos señalados.", errores };
  }

  try {
    const errorContexto = await verificarContexto(productoId);
    if (errorContexto) return { mensaje: errorContexto };
  } catch (error) {
    console.error("Error al verificar el producto de la imagen", error);
    return { mensaje: "No se pudo verificar el producto. Intentá nuevamente." };
  }

  let rutaSubida: string | null = null;

  try {
    const blob = await subirImagenProducto(productoId, archivo);
    rutaSubida = blob.url;
    await crearImagen(productoId, blob.url, resultadoDatos.data);
  } catch (error) {
    if (rutaSubida) {
      try {
        await eliminarImagenPropiaAlmacenada(rutaSubida, productoId);
      } catch (errorLimpieza) {
        console.error("No se pudo compensar el Blob subido", errorLimpieza);
      }
    }

    if (!rutaSubida) {
      console.error("Error al subir la imagen a Vercel Blob", error);
      return {
        mensaje:
          "No se pudo subir la imagen. Verificá la configuración de Vercel Blob e intentá nuevamente.",
      };
    }

    return { mensaje: mensajeErrorPersistencia(error) };
  }

  revalidarImagenes(productoId);
  redirect(`/admin/productos/${productoId}/imagenes?resultado=subida`);
}

export async function accionSubirImagenIntegrada(
  productoId: string,
  cargaId: string,
  formulario: FormData,
): Promise<ResultadoCargaImagenIntegrada> {
  await exigirAdministradorActivo();

  if (
    !esquemaId.safeParse(productoId).success ||
    !esquemaId.safeParse(cargaId).success
  ) {
    return { exito: false, mensaje: "La carga de imagen no es válida." };
  }

  const resultadoDatos = validarDatosImagen(leerDatos(formulario));
  const archivo = formulario.get("archivo");
  if (!resultadoDatos.success || !(archivo instanceof File)) {
    return { exito: false, mensaje: "Revisá los datos de la imagen." };
  }
  const errorArchivo = validarArchivoImagen(archivo);
  if (errorArchivo) return { exito: false, mensaje: errorArchivo };

  try {
    const errorContexto = await verificarContexto(productoId);
    if (errorContexto) return { exito: false, mensaje: errorContexto };

    const huella = await calcularHuellaArchivo(archivo);
    const pathname = crearPathnameCargaImagen(
      productoId,
      cargaId,
      huella,
      archivo.type,
    );
    const resultado = await ejecutarCargaImagenIdempotente({
      pathnameEsperado: pathname,
      tipoEsperado: archivo.type,
      tamanoEsperado: archivo.size,
      datos: resultadoDatos.data,
      dependencias: {
        buscarRegistroPorCarga: () =>
          obtenerImagenPorCarga(productoId, cargaId),
        buscarRegistroPorRuta: (ruta) => obtenerImagenPorRuta(productoId, ruta),
        buscarBlobs: () => buscarBlobsCargaImagen(productoId, cargaId),
        subirBlob: () => subirImagenProductoIdempotente(pathname, archivo),
        persistir: (ruta, datos) => crearImagen(productoId, ruta, datos),
        eliminarBlob: (ruta) =>
          eliminarImagenPropiaAlmacenada(ruta, productoId),
        esReferenciaPropia: (ruta) => {
          const identidad = resolverIdentidadBlobActiva();
          return (
            identidad.valida &&
            clasificarReferenciaBlob(ruta, identidad).tipo === "propia"
          );
        },
      },
    });

    if (!resultado.exito) {
      if (resultado.codigo === "IDENTIFICADOR_REUTILIZADO") {
        return {
          exito: false,
          mensaje:
            "Este intento de carga ya corresponde a otra fotografía. Volvé a seleccionarla.",
        };
      }
      return {
        exito: false,
        mensaje: resultado.limpiezaFallida
          ? "La imagen no pudo asociarse y el archivo remoto requiere limpieza. Podés reintentar sin duplicar el producto."
          : "La imagen no pudo asociarse al producto. Podés reintentar.",
      };
    }

    revalidarImagenes(productoId);
    return {
      exito: true,
      mensaje: resultado.recuperada
        ? "Imagen recuperada correctamente."
        : "Imagen guardada correctamente.",
      imagen: {
        id: resultado.imagen.id,
        rutaImagen: resultado.imagen.rutaImagen,
        textoAlternativo: resultado.imagen.textoAlternativo,
        orden: resultado.imagen.orden,
        esPrincipal: resultado.imagen.esPrincipal,
      },
      recuperada: resultado.recuperada,
    };
  } catch (error) {
    console.error("Error en la carga integrada de imagen", error);
    return {
      exito: false,
      mensaje: "No se pudo guardar la imagen. Podés reintentar.",
    };
  }
}

export async function accionActualizarImagen(
  productoId: string,
  imagenId: string,
  _estadoAnterior: EstadoFormularioImagen,
  formulario: FormData,
): Promise<EstadoFormularioImagen> {
  await exigirAdministradorActivo();

  if (
    !esquemaId.safeParse(productoId).success ||
    !esquemaId.safeParse(imagenId).success
  ) {
    return { mensaje: "El identificador de la imagen no es válido." };
  }

  const resultado = validarDatosImagen({
    ...leerDatos(formulario),
    esPrincipal: false,
  });
  if (!resultado.success) {
    return {
      mensaje: "Revisá los campos señalados.",
      errores: mapearErroresImagen(resultado.error),
    };
  }

  try {
    const errorContexto = await verificarContexto(productoId, imagenId);
    if (errorContexto) return { mensaje: errorContexto };

    await actualizarImagen(productoId, imagenId, {
      textoAlternativo: resultado.data.textoAlternativo,
      orden: resultado.data.orden,
    });
    revalidarImagenes(productoId);
    return { mensaje: "Datos de la imagen actualizados." };
  } catch (error) {
    return { mensaje: mensajeErrorPersistencia(error) };
  }
}

export async function accionDefinirImagenPrincipal(
  productoId: string,
  imagenId: string,
  estadoAnterior: EstadoAccionImagen,
): Promise<EstadoAccionImagen> {
  void estadoAnterior;
  await exigirAdministradorActivo();

  if (
    !esquemaId.safeParse(productoId).success ||
    !esquemaId.safeParse(imagenId).success
  ) {
    return { mensaje: "El identificador de la imagen no es válido." };
  }

  try {
    const imagen = await definirImagenPrincipal(productoId, imagenId);
    if (!imagen) return { mensaje: "La imagen ya no existe." };

    revalidarImagenes(productoId);
    return { exito: true, mensaje: "Imagen principal actualizada." };
  } catch (error) {
    console.error("Error al definir la imagen principal", error);
    return { mensaje: "No se pudo definir la imagen principal." };
  }
}

export async function accionEliminarImagen(
  productoId: string,
  imagenId: string,
  estadoAnterior: EstadoAccionImagen,
  formulario: FormData,
): Promise<EstadoAccionImagen> {
  void estadoAnterior;
  await exigirAdministradorActivo();

  if (
    !esquemaId.safeParse(productoId).success ||
    !esquemaId.safeParse(imagenId).success
  ) {
    return { mensaje: "El identificador de la imagen no es válido." };
  }
  if (!tieneConfirmacionEliminacion(formulario, "imagen", imagenId)) {
    return { mensaje: "Confirmá explícitamente la eliminación de la imagen." };
  }

  try {
    const imagen = await eliminarImagen(productoId, imagenId);
    if (!imagen) return { mensaje: "La imagen ya no existe." };

    let mensaje: string;
    try {
      const referencias = await obtenerRutasImagenReferenciadas([
        imagen.rutaImagen,
      ]);
      const resultado = await eliminarImagenAlmacenada({
        rutaImagen: imagen.rutaImagen,
        productoId,
        referenciadaPorOtroRegistro: referencias.has(imagen.rutaImagen),
      });
      if (resultado.estado === "eliminada") {
        mensaje = "Imagen eliminada.";
      } else if (resultado.estado === "referencia_productiva") {
        mensaje =
          "La referencia heredada se quitó del producto. El archivo de Producción no fue eliminado.";
      } else if (resultado.estado === "referencia_externa") {
        mensaje =
          "La referencia se quitó del producto. El archivo pertenece a otro almacenamiento y no fue eliminado.";
      } else if (resultado.estado === "referencia_compartida") {
        mensaje =
          "La referencia se quitó del producto, pero el archivo continúa asociado a otro registro y no fue eliminado.";
      } else if (resultado.estado === "otro_producto") {
        mensaje =
          "La referencia se quitó del producto, pero el pathname pertenece a otro producto y no fue eliminado.";
      } else if (resultado.estado === "pathname_no_autorizado") {
        mensaje =
          "La referencia se quitó del producto, pero su pathname no está autorizado y no se intentó eliminar el archivo.";
      } else if (resultado.estado === "url_invalida") {
        mensaje =
          "La referencia se quitó del producto, pero su URL no es válida y no se intentó eliminar ningún archivo.";
      } else {
        mensaje =
          "La referencia se quitó del producto, pero la configuración de Blob no pudo verificarse y no se intentó eliminar ningún archivo.";
      }
    } catch (errorBlob) {
      console.error("No se pudo eliminar el archivo de Vercel Blob", errorBlob);
      mensaje =
        "La imagen se quitó del producto, pero el archivo remoto no pudo limpiarse.";
    }

    revalidarImagenes(productoId);
    return { exito: true, mensaje };
  } catch (error) {
    console.error("Error al eliminar la imagen", error);
    return { mensaje: "No se pudo eliminar la imagen." };
  }
}
