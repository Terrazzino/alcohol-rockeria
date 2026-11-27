"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  CANTIDAD_MAXIMA_ITEM_CARRITO,
  esCantidadCarritoValida,
  type SeleccionCarrito,
} from "@/domain/carrito";
import type { DetalleProductoPublico } from "@/domain/detalle-producto";
import { formatearPrecioArgentino } from "@/domain/productos";
import { crearUrlConsultaWhatsApp } from "@/domain/whatsapp";

import { useCarrito } from "./proveedor-carrito";

export function SelectorCarritoProducto({
  producto,
  numeroWhatsapp,
}: {
  producto: DetalleProductoPublico;
  numeroWhatsapp: string | null;
}) {
  const { agregar, persistenciaDisponible } = useCarrito();
  const [varianteId, setVarianteId] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [mensaje, setMensaje] = useState<{
    tipo: "exito" | "error";
    texto: string;
  } | null>(null);
  const [procesando, setProcesando] = useState(false);
  const temporizador = useRef<number | null>(null);
  const varianteSeleccionada = producto.variantes.find(
    (variante) => variante.id === varianteId,
  );
  const cantidadNumerica = Number(cantidad);

  function construirSeleccion(): SeleccionCarrito {
    return {
      productoId: producto.id,
      slug: producto.slug,
      nombre: producto.nombre,
      variante: varianteSeleccionada
        ? {
            id: varianteSeleccionada.id,
            nombre: varianteSeleccionada.nombre,
          }
        : null,
      precioUnitario: varianteSeleccionada?.precio ?? producto.precioBase,
      imagen: producto.imagenes[0]
        ? {
            rutaImagen: producto.imagenes[0].rutaImagen,
            textoAlternativo: producto.imagenes[0].textoAlternativo,
          }
        : null,
    };
  }

  const seleccionListaParaConsultar =
    esCantidadCarritoValida(cantidadNumerica) &&
    (producto.variantes.length === 0 || Boolean(varianteSeleccionada));
  const urlConsulta = seleccionListaParaConsultar
    ? crearUrlConsultaWhatsApp(numeroWhatsapp, [
        { ...construirSeleccion(), cantidad: cantidadNumerica },
      ])
    : null;

  useEffect(
    () => () => {
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current);
      }
    },
    [],
  );

  function agregarSeleccion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (procesando) return;

    if (producto.variantes.length > 0 && !varianteSeleccionada) {
      setMensaje({
        tipo: "error",
        texto: "Seleccioná un talle antes de agregar.",
      });
      return;
    }

    const seleccion = construirSeleccion();

    setProcesando(true);
    const resultado = agregar(seleccion, cantidadNumerica);
    setMensaje({
      tipo: resultado.exito ? "exito" : "error",
      texto: resultado.mensaje,
    });
    temporizador.current = window.setTimeout(() => setProcesando(false), 400);
  }

  return (
    <section aria-labelledby="titulo-seleccion-producto" className="mt-5">
      <form onSubmit={agregarSeleccion} noValidate>
        <fieldset disabled={procesando}>
          <legend
            id="titulo-seleccion-producto"
            className="font-display text-xl font-bold uppercase tracking-wide text-foreground"
          >
            Talles
          </legend>

          {producto.variantes.length === 0 ? (
            <Card className="mt-3">
              <CardContent className="!p-3.5">
                <p className="text-sm leading-6 text-foreground-secondary">
                  Este producto no tiene talles. Podés agregarlo directamente.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {producto.variantes.map((variante) => (
                <label
                  key={variante.id}
                  className={`relative min-h-20 cursor-pointer rounded-sm border border-border bg-surface p-3 transition-colors hover:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${varianteId === variante.id ? "border-accent ring-1 ring-accent" : ""}`}
                >
                  <input
                    type="radio"
                    name="variante"
                    value={variante.id}
                    checked={varianteId === variante.id}
                    onChange={(evento) => {
                      setVarianteId(evento.target.value);
                      setMensaje(null);
                    }}
                    className="absolute right-3 top-3 size-4 accent-accent"
                  />
                  <span className="block pr-6 font-display text-base font-bold uppercase tracking-wide text-foreground sm:text-lg">
                    {variante.nombre}
                  </span>
                  <span className="mt-2 block text-sm font-bold tabular-nums text-accent sm:text-base">
                    {formatearPrecioArgentino(variante.precio)}
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {variante.usaPrecioBase
                      ? "Precio base del producto"
                      : "Precio específico"}
                  </span>
                </label>
              ))}
            </div>
          )}

          <div className="mt-4 rounded-sm border border-border bg-surface p-3.5 sm:p-4">
            <h2 className="font-display text-lg font-bold uppercase tracking-wide">
              Preparar consulta
            </h2>
            <p className="mt-1.5 text-sm leading-5 text-foreground-secondary">
              Elegí una cantidad y agregá el producto. No se reserva stock ni se
              genera una compra.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[7rem_1fr]">
              <Input
                id="cantidad-producto"
                label="Cantidad"
                type="number"
                inputMode="numeric"
                value={cantidad}
                min={1}
                max={CANTIDAD_MAXIMA_ITEM_CARRITO}
                step={1}
                onChange={(evento) => {
                  setCantidad(evento.target.value);
                  setMensaje(null);
                }}
                density="compact"
                required
              />
              <div className="grid gap-2 sm:grid-cols-2 sm:self-end">
                <Button type="submit" disabled={procesando} className="w-full">
                  {procesando ? "Agregando…" : "Agregar al carrito"}
                </Button>
                {urlConsulta ? (
                  <a
                    href={urlConsulta}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({
                      variant: "secondary",
                      className: "w-full",
                    })}
                  >
                    Consultar producto
                  </a>
                ) : (
                  <Button variant="secondary" className="w-full" disabled>
                    Consultar producto
                  </Button>
                )}
              </div>
            </div>
          </div>
        </fieldset>
      </form>

      {mensaje && (
        <p
          role={mensaje.tipo === "error" ? "alert" : "status"}
          className={`mt-4 rounded-sm border p-3 text-sm ${
            mensaje.tipo === "error"
              ? "border-error/40 bg-error-soft text-error-light"
              : "border-success/40 bg-success-soft text-success"
          }`}
        >
          {mensaje.texto}
        </p>
      )}
      {!persistenciaDisponible && (
        <p role="status" className="mt-3 text-sm text-error-light">
          El carrito funciona durante esta visita, pero el navegador no permite
          guardarlo para más adelante.
        </p>
      )}
      {!numeroWhatsapp && (
        <p role="status" className="mt-3 text-sm text-muted">
          La consulta directa no está disponible hasta que el comercio configure
          su WhatsApp.
        </p>
      )}
    </section>
  );
}
