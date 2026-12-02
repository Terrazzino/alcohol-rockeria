"use server";

import { reconciliarCarritoPersistido } from "@/data/carrito";
import { validarItemsCarrito, type ItemCarrito } from "@/domain/carrito";

export interface EstadoReconciliacionCarrito {
  exito: boolean;
  items?: ItemCarrito[];
  mensaje?: string;
}

export async function accionReconciliarCarrito(
  entrada: unknown,
): Promise<EstadoReconciliacionCarrito> {
  const items = validarItemsCarrito(entrada);
  if (!items) {
    return {
      exito: false,
      mensaje: "El carrito guardado no tiene un formato válido.",
    };
  }

  try {
    const resultado = await reconciliarCarritoPersistido(items);
    const cambios: string[] = [];
    if (resultado.actualizados > 0) {
      cambios.push(
        `Se actualizaron ${resultado.actualizados} ${resultado.actualizados === 1 ? "selección" : "selecciones"} con los datos actuales.`,
      );
    }
    if (resultado.eliminados.length > 0) {
      cambios.push(
        `Se quitaron selecciones que ya no existen o cambiaron sus talles: ${resultado.eliminados.join(", ")}.`,
      );
    }

    return {
      exito: true,
      items: resultado.items,
      mensaje: cambios.join(" ") || undefined,
    };
  } catch (error) {
    console.error("Error al reconciliar el carrito", error);
    return {
      exito: false,
      mensaje:
        "No pudimos comprobar los datos actuales del carrito. Intentá nuevamente.",
    };
  }
}
