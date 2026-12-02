"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";

import { DialogoConfirmacion } from "@/components/admin/dialogo-confirmacion";
import {
  CAMPO_CONFIRMACION_ELIMINACION,
  crearConfirmacionEliminacion,
} from "@/domain/confirmacion-destructiva";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  resolverGaleriaTrasEliminar,
  type ImagenProductoListado,
} from "@/domain/imagenes";
import {
  accionDefinirImagenPrincipal,
  accionEliminarImagen,
} from "@/features/imagenes/acciones";

export function GaleriaImagenesProducto({
  productoId,
  imagenesIniciales,
}: {
  productoId: string;
  imagenesIniciales: ImagenProductoListado[];
}) {
  const [imagenes, setImagenes] = useState(imagenesIniciales);
  const [mensajeGaleria, setMensajeGaleria] = useState<string>();

  function definirPrincipal(id: string) {
    setImagenes((actuales) =>
      actuales.map((imagen) => ({
        ...imagen,
        esPrincipal: imagen.id === id,
      })),
    );
  }

  function quitarImagen(id: string, mensaje?: string) {
    setImagenes((actuales) => resolverGaleriaTrasEliminar(actuales, id));
    setMensajeGaleria(mensaje);
  }

  return (
    <section
      aria-labelledby="titulo-galeria-integrada"
      className="mt-5 rounded-sm border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="titulo-galeria-integrada"
            className="font-display text-xl font-bold uppercase tracking-wide"
          >
            Imágenes existentes
          </h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            Definí la principal o quitá imágenes sin salir del producto.
          </p>
        </div>
        <Link
          href={`/admin/productos/${productoId}/imagenes`}
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          Gestión avanzada
        </Link>
      </div>

      {mensajeGaleria ? (
        <p role="status" className="mt-3 text-sm text-foreground-secondary">
          {mensajeGaleria}
        </p>
      ) : null}

      {imagenes.length === 0 ? (
        <p className="mt-4 rounded-sm border border-dashed border-border p-3 text-sm text-muted">
          Este producto todavía no tiene imágenes guardadas.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {imagenes.map((imagen) => (
            <ImagenIntegrada
              key={imagen.id}
              productoId={productoId}
              imagen={imagen}
              onPrincipal={definirPrincipal}
              onEliminar={quitarImagen}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ImagenIntegrada({
  productoId,
  imagen,
  onPrincipal,
  onEliminar,
}: {
  productoId: string;
  imagen: ImagenProductoListado;
  onPrincipal: (id: string) => void;
  onEliminar: (id: string, mensaje?: string) => void;
}) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [mensaje, setMensaje] = useState<string>();
  const [esError, setEsError] = useState(false);
  const [pendiente, iniciarTransicion] = useTransition();

  return (
    <article className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-sm border border-border bg-background-secondary p-3">
      <div className="relative aspect-square overflow-hidden rounded-sm border border-border bg-background">
        <Image
          src={imagen.rutaImagen}
          alt={imagen.textoAlternativo}
          fill
          sizes="80px"
          className="object-contain"
        />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-start gap-2">
          {imagen.esPrincipal ? (
            <Badge variant="accent">Principal</Badge>
          ) : null}
          <p className="line-clamp-2 text-xs leading-5 text-foreground-secondary">
            {imagen.textoAlternativo}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {!imagen.esPrincipal ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 px-3"
              disabled={pendiente}
              onClick={() =>
                iniciarTransicion(async () => {
                  const resultado = await accionDefinirImagenPrincipal(
                    productoId,
                    imagen.id,
                    {},
                  );
                  setMensaje(resultado.mensaje);
                  setEsError(!resultado.exito);
                  if (resultado.exito) onPrincipal(imagen.id);
                })
              }
            >
              Hacer principal
            </Button>
          ) : null}
          <Button
            type="button"
            variant="danger"
            size="sm"
            className="min-h-11 px-3"
            disabled={pendiente}
            onClick={() => setDialogoAbierto(true)}
          >
            Eliminar
          </Button>
        </div>
        {mensaje ? (
          <p
            role={esError ? "alert" : "status"}
            className={`mt-2 text-xs ${esError ? "text-error-light" : "text-success"}`}
          >
            {mensaje}
          </p>
        ) : null}
      </div>

      <DialogoConfirmacion
        abierto={dialogoAbierto}
        titulo="¿Eliminar esta imagen?"
        descripcion={`Se quitará la referencia de “${imagen.textoAlternativo}”. El archivo sólo se borrará si pertenece al almacenamiento autorizado; una referencia heredada de Producción conservará el archivo original. Si es la principal, la siguiente ocupará su lugar.`}
        procesando={pendiente}
        alCancelar={() => setDialogoAbierto(false)}
        alConfirmar={() =>
          iniciarTransicion(async () => {
            const formulario = new FormData();
            formulario.set(
              CAMPO_CONFIRMACION_ELIMINACION,
              crearConfirmacionEliminacion("imagen", imagen.id),
            );
            const resultado = await accionEliminarImagen(
              productoId,
              imagen.id,
              {},
              formulario,
            );
            if (resultado.exito) {
              setDialogoAbierto(false);
              onEliminar(imagen.id, resultado.mensaje);
              return;
            }
            setMensaje(resultado.mensaje);
            setEsError(true);
          })
        }
      />
    </article>
  );
}
