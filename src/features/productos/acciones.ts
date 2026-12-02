"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  actualizarProducto,
  cambiarDestacadoProducto,
  cambiarEstadoProducto,
  crearProducto,
  eliminarProducto,
  ErrorGuardadoProducto,
} from "@/data/productos";
import { obtenerRutasImagenReferenciadas } from "@/data/imagenes";
import { tieneConfirmacionEliminacion } from "@/domain/confirmacion-destructiva";
import {
  ESTADOS_PUBLICACION_PRODUCTO,
  mapearErroresProducto,
  resolverEstadoPersistido,
  validarProducto,
  type ErroresProducto,
} from "@/domain/productos";
import { exigirAdministradorActivo } from "@/features/autenticacion/sesion";
import {
  eliminarImagenesAlmacenadas,
  type ResumenEliminacionImagenesAlmacenadas,
} from "@/lib/almacenamiento-imagenes";

export interface EstadoFormularioProducto {
  exito?: boolean;
  productoId?: string;
  guardadoId?: string;
  mensaje?: string;
  errores?: ErroresProducto;
}

export interface EstadoAccionProducto {
  exito?: boolean;
  mensaje?: string;
}

const esquemaId = z.uuid();
const esquemaPublicacion = z.enum(ESTADOS_PUBLICACION_PRODUCTO);

function leerFormulario(formulario: FormData) {
  return {
    nombre: formulario.get("nombre"),
    slug: formulario.get("slug"),
    descripcion: formulario.get("descripcion"),
    precioBase: formulario.get("precioBase"),
    categoriaId: formulario.get("categoriaId"),
    categoriaNueva: formulario.get("categoriaNueva"),
    tematicaId: formulario.get("tematicaId"),
    tematicaNueva: formulario.get("tematicaNueva"),
    publicacion: formulario.get("publicacion"),
    destacado: formulario.get("destacado") === "on",
    orden: formulario.get("orden"),
    talles: formulario.get("talles"),
    confirmarEliminacionTallesConDatos:
      formulario.get("confirmarEliminacionTallesConDatos") === "on",
  };
}

function esErrorPrisma(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

function errorFormulario(error: unknown): EstadoFormularioProducto {
  if (error instanceof ErrorGuardadoProducto) {
    if (error.codigo === "REFERENCIA_INVALIDA") {
      return { mensaje: error.message };
    }
    if (error.codigo === "TALLE_AJENO") {
      return { mensaje: error.message, errores: { talles: error.message } };
    }
    if (error.codigo === "CONFIRMACION_REQUERIDA") {
      return {
        mensaje: error.message,
        errores: { confirmarEliminacionTallesConDatos: error.message },
      };
    }
    if (error.codigo === "CREACION_REPETIDA_CONFLICTIVA") {
      return { mensaje: error.message };
    }
    return { mensaje: "El producto ya no existe." };
  }

  if (esErrorPrisma(error) && error.code === "P2002") {
    return {
      mensaje: "No se pudo guardar el producto.",
      errores: { slug: "Ya existe un producto con este slug." },
    };
  }

  if (esErrorPrisma(error) && error.code === "P2003") {
    return {
      mensaje:
        "La categoría o temática seleccionada ya no existe. Actualizá la página e intentá nuevamente.",
    };
  }

  if (esErrorPrisma(error) && error.code === "P2025") {
    return { mensaje: "El producto ya no existe." };
  }

  console.error("Error al guardar el producto", error);
  return { mensaje: "Ocurrió un error al guardar. Intentá nuevamente." };
}

export async function accionCrearProducto(
  _estadoAnterior: EstadoFormularioProducto,
  formulario: FormData,
): Promise<EstadoFormularioProducto> {
  await exigirAdministradorActivo();
  const idCreacion = formulario.get("idCreacion");
  const resultadoIdCreacion = esquemaId.safeParse(idCreacion);
  if (!resultadoIdCreacion.success) {
    return { mensaje: "El identificador de creación no es válido." };
  }
  const resultado = validarProducto(leerFormulario(formulario));

  if (!resultado.success) {
    return {
      mensaje: "Revisá los campos señalados.",
      errores: mapearErroresProducto(resultado.error),
    };
  }

  try {
    const producto = await crearProducto(
      resultadoIdCreacion.data,
      resultado.data,
    );
    revalidatePath("/admin/productos");
    return {
      exito: true,
      productoId: producto.id,
      guardadoId: crypto.randomUUID(),
      mensaje: "Producto guardado. Preparando imágenes…",
    };
  } catch (error) {
    return errorFormulario(error);
  }
}

export async function accionActualizarProducto(
  id: string,
  _estadoAnterior: EstadoFormularioProducto,
  formulario: FormData,
): Promise<EstadoFormularioProducto> {
  await exigirAdministradorActivo();

  if (!esquemaId.safeParse(id).success) {
    return { mensaje: "El identificador del producto no es válido." };
  }

  const resultado = validarProducto(leerFormulario(formulario));
  if (!resultado.success) {
    return {
      mensaje: "Revisá los campos señalados.",
      errores: mapearErroresProducto(resultado.error),
    };
  }

  try {
    await actualizarProducto(id, resultado.data);
    revalidatePath("/admin/productos");
    return {
      exito: true,
      productoId: id,
      guardadoId: crypto.randomUUID(),
      mensaje: "Producto actualizado. Preparando imágenes…",
    };
  } catch (error) {
    return errorFormulario(error);
  }
}

export async function accionCambiarEstadoProducto(
  id: string,
  estadoAnterior: EstadoAccionProducto,
  formulario: FormData,
): Promise<EstadoAccionProducto> {
  void estadoAnterior;
  await exigirAdministradorActivo();

  if (!esquemaId.safeParse(id).success) {
    return { mensaje: "El identificador del producto no es válido." };
  }

  const resultadoPublicacion = esquemaPublicacion.safeParse(
    formulario.get("publicacion"),
  );
  if (!resultadoPublicacion.success) {
    return { mensaje: "Seleccioná un estado válido." };
  }

  try {
    await cambiarEstadoProducto(
      id,
      resolverEstadoPersistido(resultadoPublicacion.data),
    );
    revalidatePath("/admin/productos");
    return { exito: true, mensaje: "Estado actualizado." };
  } catch (error) {
    if (esErrorPrisma(error) && error.code === "P2025") {
      return { mensaje: "El producto ya no existe." };
    }

    console.error("Error al cambiar el estado del producto", error);
    return { mensaje: "No se pudo cambiar el estado." };
  }
}

export async function accionCambiarDestacadoProducto(
  id: string,
  destacado: boolean,
  estadoAnterior: EstadoAccionProducto,
): Promise<EstadoAccionProducto> {
  void estadoAnterior;
  await exigirAdministradorActivo();

  if (!esquemaId.safeParse(id).success) {
    return { mensaje: "El identificador del producto no es válido." };
  }

  try {
    await cambiarDestacadoProducto(id, destacado);
    revalidatePath("/admin/productos");
    return {
      exito: true,
      mensaje: destacado ? "Producto destacado." : "Destacado quitado.",
    };
  } catch (error) {
    if (esErrorPrisma(error) && error.code === "P2025") {
      return { mensaje: "El producto ya no existe." };
    }

    console.error("Error al cambiar el destacado del producto", error);
    return { mensaje: "No se pudo cambiar el destacado." };
  }
}

export async function accionEliminarProducto(
  id: string,
  estadoAnterior: EstadoAccionProducto,
  formulario: FormData,
): Promise<EstadoAccionProducto> {
  void estadoAnterior;
  await exigirAdministradorActivo();

  if (!esquemaId.safeParse(id).success) {
    return { mensaje: "El identificador del producto no es válido." };
  }
  if (!tieneConfirmacionEliminacion(formulario, "producto", id)) {
    return { mensaje: "Confirmá explícitamente la eliminación del producto." };
  }

  try {
    const rutasImagenes = await eliminarProducto(id);
    if (!rutasImagenes) return { mensaje: "El producto ya no existe." };

    let limpieza: ResumenEliminacionImagenesAlmacenadas;
    try {
      const referenciasVigentes =
        await obtenerRutasImagenReferenciadas(rutasImagenes);
      limpieza = await eliminarImagenesAlmacenadas(
        rutasImagenes.map((rutaImagen) => ({
          rutaImagen,
          productoId: id,
          referenciadaPorOtroRegistro: referenciasVigentes.has(rutaImagen),
        })),
      );
    } catch (errorLimpieza) {
      console.error(
        "No se pudo verificar o limpiar el almacenamiento del producto",
        errorLimpieza,
      );
      limpieza = {
        eliminadas: 0,
        referenciasProductivas: 0,
        referenciasExternas: 0,
        referenciasCompartidas: 0,
        pathnamesNoAutorizados: 0,
        referenciasOtroProducto: 0,
        urlsInvalidas: 0,
        configuracionesInvalidas: 0,
        fallidas: rutasImagenes.length,
      };
    }
    if (limpieza.fallidas > 0) {
      console.error(
        "No se pudieron eliminar todos los archivos Blob del producto",
        { cantidad: limpieza.fallidas },
      );
    }
    revalidatePath("/admin/productos");
    revalidatePath("/admin/imagenes");
    const advertencias: string[] = [];
    if (limpieza.referenciasProductivas > 0) {
      advertencias.push(
        "Las referencias heredadas de Producción se quitaron sin eliminar sus archivos.",
      );
    }
    if (limpieza.referenciasExternas > 0) {
      advertencias.push(
        "Las referencias de otro almacenamiento se quitaron sin eliminar sus archivos.",
      );
    }
    if (limpieza.referenciasCompartidas > 0) {
      advertencias.push(
        "Algunos archivos continúan referenciados por otros registros y no se eliminaron.",
      );
    }
    if (limpieza.pathnamesNoAutorizados > 0) {
      advertencias.push(
        "Algunos pathnames no están autorizados y no se intentó eliminarlos.",
      );
    }
    if (limpieza.referenciasOtroProducto > 0) {
      advertencias.push(
        "Algunos pathnames pertenecen a otro producto y no se intentó eliminarlos.",
      );
    }
    if (limpieza.urlsInvalidas > 0) {
      advertencias.push(
        "Las referencias inválidas se quitaron sin intentar borrar archivos.",
      );
    }
    if (limpieza.configuracionesInvalidas > 0) {
      advertencias.push(
        "La configuración de Blob no pudo verificarse para algunos archivos y no se intentó eliminarlos.",
      );
    }
    if (limpieza.fallidas > 0) {
      advertencias.push("Algunos archivos remotos no pudieron limpiarse.");
    }
    return {
      exito: true,
      mensaje: ["Producto eliminado.", ...advertencias].join(" "),
    };
  } catch (error) {
    if (esErrorPrisma(error) && error.code === "P2025") {
      return { mensaje: "El producto ya no existe." };
    }

    console.error("Error al eliminar el producto", error);
    return { mensaje: "No se pudo eliminar el producto." };
  }
}
