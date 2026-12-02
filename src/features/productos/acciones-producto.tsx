"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { DialogoConfirmacion } from "@/components/admin/dialogo-confirmacion";
import {
  CAMPO_CONFIRMACION_ELIMINACION,
  crearConfirmacionEliminacion,
} from "@/domain/confirmacion-destructiva";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  ESTADOS_PUBLICACION_PRODUCTO,
  ETIQUETAS_PUBLICACION_PRODUCTO,
  obtenerPublicacionProducto,
  type EstadoProductoDominio,
} from "@/domain/productos";
import {
  accionCambiarDestacadoProducto,
  accionCambiarEstadoProducto,
  accionEliminarProducto,
  type EstadoAccionProducto,
} from "@/features/productos/acciones";

interface AccionesProductoProps {
  id: string;
  nombre: string;
  estado: EstadoProductoDominio;
  destacado: boolean;
  cantidadVariantes: number;
  cantidadImagenes: number;
}

const estadoInicial: EstadoAccionProducto = {};

export function AccionesProducto({
  id,
  nombre,
  estado,
  destacado,
  cantidadVariantes,
  cantidadImagenes,
}: AccionesProductoProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [estadoCambio, accionEstado, cambiandoEstado] = useActionState(
    accionCambiarEstadoProducto.bind(null, id),
    estadoInicial,
  );
  const [estadoDestacado, accionDestacado, cambiandoDestacado] = useActionState(
    accionCambiarDestacadoProducto.bind(null, id, !destacado),
    estadoInicial,
  );
  const [estadoEliminar, accionEliminar, eliminando] = useActionState(
    accionEliminarProducto.bind(null, id),
    estadoInicial,
  );
  const mensajeError =
    (!estadoCambio.exito && estadoCambio.mensaje) ||
    (!estadoDestacado.exito && estadoDestacado.mensaje);

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/admin/productos/${id}/editar`}
          className={buttonStyles({
            size: "sm",
            className: "min-h-11 px-3 tracking-[0.1em]",
          })}
        >
          Editar
        </Link>
        <Link
          href={`/admin/productos/${id}/imagenes`}
          className={buttonStyles({
            variant: "secondary",
            size: "sm",
            className: "min-h-11 px-3 tracking-[0.1em]",
          })}
        >
          Imágenes <span aria-hidden="true">·</span> {cantidadImagenes}
        </Link>
        <Link
          href={`/admin/productos/${id}/variantes`}
          className={buttonStyles({
            variant: "secondary",
            size: "sm",
            className: "min-h-11 px-3 tracking-[0.1em]",
          })}
        >
          Talles <span aria-hidden="true">·</span> {cantidadVariantes}
        </Link>
      </div>

      <details className="group rounded-sm border border-border bg-background-secondary">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-xs font-bold uppercase tracking-[0.1em] text-foreground-secondary transition-colors marker:content-none hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
          Más acciones
          <span
            aria-hidden="true"
            className="text-base transition-transform group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="grid gap-3 border-t border-border p-3">
          <form
            action={accionEstado}
            className="grid gap-2 sm:grid-cols-[1fr_auto]"
          >
            <label
              className="text-xs font-bold uppercase tracking-wider text-muted sm:col-span-2"
              htmlFor={`estado-${id}`}
            >
              Publicación de {nombre}
            </label>
            <select
              id={`estado-${id}`}
              name="publicacion"
              defaultValue={obtenerPublicacionProducto(estado)}
              className="min-h-11 rounded-sm border border-border bg-surface px-3 text-base text-foreground focus:border-accent focus:outline-2 focus:outline-offset-2 focus:outline-accent sm:text-sm"
            >
              {ESTADOS_PUBLICACION_PRODUCTO.map((publicacion) => (
                <option key={publicacion} value={publicacion}>
                  {ETIQUETAS_PUBLICACION_PRODUCTO[publicacion]}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              className="min-h-11 px-3"
              disabled={cambiandoEstado}
            >
              {cambiandoEstado ? "Guardando…" : "Guardar"}
            </Button>
          </form>
          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            <form action={accionDestacado}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="min-h-11 px-3"
                disabled={cambiandoDestacado}
                aria-label={`${destacado ? "Desmarcar como destacado" : "Marcar como destacado"} ${nombre}`}
              >
                {cambiandoDestacado
                  ? "Guardando…"
                  : destacado
                    ? "Quitar destacado"
                    : "Destacar"}
              </Button>
            </form>
            <Button
              variant="danger"
              size="sm"
              className="min-h-11 px-3"
              onClick={() => setDialogoAbierto(true)}
            >
              Eliminar
            </Button>
          </div>
        </div>
      </details>
      {mensajeError ? (
        <p role="alert" className="w-full text-sm text-error-light">
          {mensajeError}
        </p>
      ) : null}
      <form action={accionEliminar} className="hidden" id={`eliminar-${id}`}>
        <input
          type="hidden"
          name={CAMPO_CONFIRMACION_ELIMINACION}
          value={crearConfirmacionEliminacion("producto", id)}
        />
      </form>
      <DialogoConfirmacion
        abierto={dialogoAbierto && !estadoEliminar.exito}
        titulo={`¿Eliminar “${nombre}”?`}
        descripcion="Esta acción elimina el producto y sus referencias de forma permanente. Sólo se borrarán archivos del almacenamiento autorizado de este entorno; los archivos referenciados desde Producción se conservarán."
        procesando={eliminando}
        mensajeError={estadoEliminar.exito ? undefined : estadoEliminar.mensaje}
        alCancelar={() => setDialogoAbierto(false)}
        alConfirmar={() => {
          const formulario = document.getElementById(
            `eliminar-${id}`,
          ) as HTMLFormElement | null;
          formulario?.requestSubmit();
        }}
      />
    </div>
  );
}
