"use server";

import { revalidatePath } from "next/cache";

import { guardarSeccionConfiguracionTienda } from "@/data/configuracion-tienda";
import {
  mapearErroresConfiguracionTienda,
  seccionesConfiguracionTienda,
  validarSeccionConfiguracionTienda,
  type ErroresConfiguracionTienda,
  type SeccionConfiguracionTienda,
} from "@/domain/configuracion-tienda";
import { exigirAdministradorActivo } from "@/features/autenticacion/sesion";

export interface EstadoFormularioConfiguracion {
  mensaje?: string;
  exito?: boolean;
  errores?: ErroresConfiguracionTienda;
}

function leerSeccionFormulario(
  seccion: SeccionConfiguracionTienda,
  formulario: FormData,
) {
  return Object.fromEntries(
    seccionesConfiguracionTienda[seccion].map((campo) => [
      campo,
      formulario.get(campo),
    ]),
  );
}

export async function accionGuardarSeccionConfiguracion(
  seccion: SeccionConfiguracionTienda,
  _estadoAnterior: EstadoFormularioConfiguracion,
  formulario: FormData,
): Promise<EstadoFormularioConfiguracion> {
  await exigirAdministradorActivo();

  const resultado = validarSeccionConfiguracionTienda(
    seccion,
    leerSeccionFormulario(seccion, formulario),
  );
  if (!resultado.success) {
    return {
      mensaje: "Revisá los campos señalados.",
      errores: mapearErroresConfiguracionTienda(resultado.error),
    };
  }

  try {
    await guardarSeccionConfiguracionTienda(resultado.data);
  } catch (error) {
    console.error("Error al guardar la configuración de la tienda", error);
    return {
      mensaje: "No se pudo guardar la configuración. Intentá nuevamente.",
    };
  }

  revalidatePath("/");
  revalidatePath("/carrito");
  revalidatePath("/productos/[slug]", "page");

  return {
    exito: true,
    mensaje: "Los cambios de esta sección se guardaron correctamente.",
  };
}
