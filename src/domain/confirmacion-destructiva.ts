export type TipoEliminacionConfirmada = "imagen" | "producto";

export const CAMPO_CONFIRMACION_ELIMINACION = "confirmarEliminacion";

export function crearConfirmacionEliminacion(
  tipo: TipoEliminacionConfirmada,
  id: string,
) {
  return `eliminar:${tipo}:${id}`;
}

export function tieneConfirmacionEliminacion(
  formulario: FormData,
  tipo: TipoEliminacionConfirmada,
  id: string,
) {
  return (
    formulario.get(CAMPO_CONFIRMACION_ELIMINACION) ===
    crearConfirmacionEliminacion(tipo, id)
  );
}
