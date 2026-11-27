"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { DialogoConfirmacion } from "@/components/admin/dialogo-confirmacion";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/loading-state";
import {
  CANTIDAD_MAXIMA_ITEM_CARRITO,
  calcularSubtotalItemCarrito,
  calcularTotalCarrito,
  centavosAPrecioCarrito,
  obtenerClaveItemCarrito,
  type ItemCarrito,
} from "@/domain/carrito";
import { formatearPrecioArgentino } from "@/domain/productos";
import { crearUrlConsultaWhatsApp } from "@/domain/whatsapp";
import { accionReconciliarCarrito } from "@/features/carrito/acciones";

import { useCarrito } from "./proveedor-carrito";

function MiniaturaItem({ item }: { item: ItemCarrito }) {
  if (!item.imagen) {
    return (
      <div
        role="img"
        aria-label={`${item.nombre} no tiene imagen guardada`}
        className="flex aspect-square items-center justify-center rounded-sm border border-border bg-background-secondary font-display text-2xl font-bold text-border-strong"
      >
        AR
      </div>
    );
  }

  return (
    <div className="relative aspect-square overflow-hidden rounded-sm border border-border bg-background-secondary">
      <Image
        src={item.imagen.rutaImagen}
        alt={item.imagen.textoAlternativo}
        fill
        sizes="(max-width: 639px) 28vw, 8rem"
        className="object-contain p-2"
      />
    </div>
  );
}

function ControlCantidad({
  item,
  clave,
}: {
  item: ItemCarrito;
  clave: string;
}) {
  const { actualizarCantidad } = useCarrito();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cantidadBorrador, setCantidadBorrador] = useState(
    item.cantidad.toString(),
  );
  const cantidadBorradorNumerica = Number(cantidadBorrador);
  const cantidadBaseStepper =
    Number.isInteger(cantidadBorradorNumerica) &&
    cantidadBorradorNumerica >= 1 &&
    cantidadBorradorNumerica <= CANTIDAD_MAXIMA_ITEM_CARRITO
      ? cantidadBorradorNumerica
      : item.cantidad;

  function actualizar(cantidad: number) {
    const resultado = actualizarCantidad(clave, cantidad);
    setMensaje(resultado.exito ? null : resultado.mensaje);
    if (!resultado.exito) setCantidadBorrador(item.cantidad.toString());
  }

  function enviarCantidad(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cantidad = Number(cantidadBorrador);
    if (cantidad === item.cantidad) return;
    actualizar(cantidad);
  }

  return (
    <form onSubmit={enviarCantidad} className="grid gap-1.5">
      <label
        htmlFor={`cantidad-${clave}`}
        className="text-xs font-bold uppercase tracking-[0.1em] text-muted"
      >
        Cantidad
      </label>
      <div className="grid max-w-48 grid-cols-[2.75rem_minmax(3rem,1fr)_2.75rem] overflow-hidden rounded-sm border border-border bg-background-secondary focus-within:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
        <button
          type="button"
          className="min-h-11 border-r border-border text-xl font-bold text-foreground transition-colors hover:bg-surface-raised hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          disabled={cantidadBaseStepper <= 1}
          onClick={() => actualizar(cantidadBaseStepper - 1)}
          aria-label={`Disminuir cantidad de ${item.nombre}`}
        >
          −
        </button>
        <input
          id={`cantidad-${clave}`}
          name="cantidad"
          type="number"
          inputMode="numeric"
          value={cantidadBorrador}
          min={1}
          max={CANTIDAD_MAXIMA_ITEM_CARRITO}
          step={1}
          onChange={(evento) => {
            setCantidadBorrador(evento.target.value);
            setMensaje(null);
          }}
          onBlur={(evento) => {
            if (
              evento.relatedTarget instanceof HTMLButtonElement &&
              evento.relatedTarget.form === evento.currentTarget.form
            ) {
              return;
            }
            const cantidad = Number(cantidadBorrador);
            if (cantidad !== item.cantidad) actualizar(cantidad);
          }}
          aria-invalid={Boolean(mensaje)}
          aria-describedby={mensaje ? `cantidad-${clave}-error` : undefined}
          className="min-w-0 bg-transparent px-1 text-center text-base font-bold tabular-nums text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          required
        />
        <button
          type="button"
          className="min-h-11 border-l border-border text-xl font-bold text-foreground transition-colors hover:bg-surface-raised hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          disabled={cantidadBaseStepper >= CANTIDAD_MAXIMA_ITEM_CARRITO}
          onClick={() => actualizar(cantidadBaseStepper + 1)}
          aria-label={`Aumentar cantidad de ${item.nombre}`}
        >
          +
        </button>
      </div>
      {mensaje ? (
        <p
          id={`cantidad-${clave}-error`}
          role="alert"
          className="text-xs text-error-light"
        >
          {mensaje}
        </p>
      ) : null}
    </form>
  );
}

function LineaCarrito({
  item,
  alSolicitarEliminar,
}: {
  item: ItemCarrito;
  alSolicitarEliminar: (item: ItemCarrito) => void;
}) {
  const clave = obtenerClaveItemCarrito(item);

  return (
    <li>
      <Card>
        <CardContent className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] gap-3 !p-3 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-4 sm:!p-4">
          <MiniaturaItem item={item} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  href={`/productos/${item.slug}`}
                  className="break-words font-display text-lg font-bold uppercase leading-tight tracking-wide text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-xl"
                >
                  {item.nombre}
                </Link>
                {item.variante && (
                  <p className="mt-1 text-sm text-foreground-secondary">
                    Variante: {item.variante.nombre}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 px-2 sm:min-h-10"
                onClick={() => alSolicitarEliminar(item)}
              >
                Eliminar
              </Button>
            </div>

            <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-[minmax(11rem,1fr)_auto] sm:items-end">
              <ControlCantidad key={item.cantidad} item={item} clave={clave} />

              <div className="grid grid-cols-2 gap-3 sm:block sm:text-right">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Precio guardado
                  </p>
                  <p className="mt-1 font-semibold tabular-nums text-foreground-secondary">
                    {formatearPrecioArgentino(item.precioUnitario)} c/u
                  </p>
                </div>
                <div className="text-right sm:mt-2">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Subtotal informativo
                  </p>
                  <p className="mt-1 text-lg font-black tabular-nums text-accent sm:text-xl">
                    {formatearPrecioArgentino(
                      centavosAPrecioCarrito(calcularSubtotalItemCarrito(item)),
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

type ConfirmacionCarrito =
  { tipo: "item"; clave: string; nombre: string } | { tipo: "todo" } | null;

function AccionConsultaWhatsapp({
  urlWhatsapp,
  estadoValidacion,
  className,
}: {
  urlWhatsapp: string | null;
  estadoValidacion: "pendiente" | "validando" | "valido" | "error";
  className: string;
}) {
  if (urlWhatsapp) {
    return (
      <a
        href={urlWhatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles({ className })}
      >
        Consultar por WhatsApp
      </a>
    );
  }

  return (
    <Button className={className} disabled>
      {estadoValidacion === "validando"
        ? "Validando carrito…"
        : estadoValidacion === "error"
          ? "Validación pendiente"
          : "WhatsApp no disponible"}
    </Button>
  );
}

export function VistaCarrito({
  numeroWhatsapp,
}: {
  numeroWhatsapp: string | null;
}) {
  const {
    cantidadUnidades,
    eliminar,
    hidratado,
    items,
    persistenciaDisponible,
    reemplazar,
    vaciar,
  } = useCarrito();
  const [confirmacion, setConfirmacion] = useState<ConfirmacionCarrito>(null);
  const [estadoValidacion, setEstadoValidacion] = useState<
    "pendiente" | "validando" | "valido" | "error"
  >("pendiente");
  const [mensajeValidacion, setMensajeValidacion] = useState<string | null>(
    null,
  );
  const [reintento, setReintento] = useState(0);
  const firmaValidada = useRef<string | null>(null);
  const firmaItems = JSON.stringify(items);

  useEffect(() => {
    if (!hidratado) return;
    let cancelado = false;
    async function validar() {
      await Promise.resolve();
      if (cancelado) return;
      if (items.length === 0 || firmaValidada.current === firmaItems) {
        firmaValidada.current = firmaItems;
        setEstadoValidacion("valido");
        return;
      }

      setEstadoValidacion("validando");
      setMensajeValidacion(null);
      const resultado = await accionReconciliarCarrito(items);
      if (cancelado) return;
      if (!resultado.exito || !resultado.items) {
        setEstadoValidacion("error");
        setMensajeValidacion(
          resultado.mensaje ?? "No se pudo validar el carrito.",
        );
        return;
      }

      const firmaReconciliada = JSON.stringify(resultado.items);
      firmaValidada.current = firmaReconciliada;
      setMensajeValidacion(resultado.mensaje ?? null);
      setEstadoValidacion("valido");
      if (firmaReconciliada !== firmaItems) reemplazar(resultado.items);
    }
    void validar();

    return () => {
      cancelado = true;
    };
  }, [firmaItems, hidratado, items, reemplazar, reintento]);

  if (!hidratado) {
    return (
      <main id="contenido-principal" className="flex-1 py-14 sm:py-18">
        <Container>
          <LoadingState label="Cargando el carrito" />
        </Container>
      </main>
    );
  }

  const total = formatearPrecioArgentino(
    centavosAPrecioCarrito(calcularTotalCarrito(items)),
  );
  const urlWhatsapp =
    estadoValidacion === "valido"
      ? crearUrlConsultaWhatsApp(numeroWhatsapp, items)
      : null;

  return (
    <main
      id="contenido-principal"
      className={`flex-1 pt-6 sm:pt-8 lg:py-12 ${items.length > 0 ? "pb-32 sm:pb-36 lg:pb-12" : "pb-10"}`}
    >
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Selección temporal</p>
            <h1 className="mt-1.5 font-display text-3xl font-bold uppercase leading-none tracking-wide sm:text-4xl">
              Carrito de consulta
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-foreground-secondary">
              Prepará los productos que querés consultar. Este carrito no cobra,
              no reserva stock y no genera un pedido.
            </p>
          </div>
          {items.length > 0 && (
            <Button
              variant="danger"
              size="sm"
              className="min-h-11 sm:min-h-10"
              onClick={() => setConfirmacion({ tipo: "todo" })}
            >
              Vaciar carrito
            </Button>
          )}
        </div>

        {!persistenciaDisponible && (
          <p
            role="status"
            className="mt-4 rounded-sm border border-error/40 bg-error-soft p-3 text-sm text-error-light"
          >
            El navegador no permite guardar el carrito. La selección seguirá
            disponible solamente durante esta visita.
          </p>
        )}

        {estadoValidacion === "validando" ? (
          <p
            role="status"
            className="mt-4 rounded-sm border border-border bg-surface p-3 text-sm text-foreground-secondary"
          >
            Comprobando productos, talles y precios actuales…
          </p>
        ) : null}
        {mensajeValidacion ? (
          <div
            role={estadoValidacion === "error" ? "alert" : "status"}
            className={`mt-4 rounded-sm border p-3 text-sm ${
              estadoValidacion === "error"
                ? "border-error/40 bg-error-soft text-error-light"
                : "border-accent/40 bg-accent/10 text-foreground"
            }`}
          >
            <p>{mensajeValidacion}</p>
            {estadoValidacion === "error" ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => setReintento((actual) => actual + 1)}
              >
                Reintentar validación
              </Button>
            ) : null}
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              density="compact"
              title="Tu carrito está vacío"
              description="Explorá el catálogo y agregá los productos que quieras consultar."
              action={
                <Link href="/#productos" className={buttonStyles()}>
                  Ver productos
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <div className="min-w-0">
              <ul className="grid min-w-0 gap-3">
                {items.map((item) => (
                  <LineaCarrito
                    key={obtenerClaveItemCarrito(item)}
                    item={item}
                    alSolicitarEliminar={(seleccion) =>
                      setConfirmacion({
                        tipo: "item",
                        clave: obtenerClaveItemCarrito(seleccion),
                        nombre: seleccion.variante
                          ? `${seleccion.nombre} / ${seleccion.variante.nombre}`
                          : seleccion.nombre,
                      })
                    }
                  />
                ))}
              </ul>
              <p className="mt-3 rounded-sm border border-border bg-surface/70 p-3 text-xs leading-5 text-muted lg:hidden">
                Los precios son informativos y la disponibilidad debe
                confirmarse con el comercio al realizar la consulta.
              </p>
            </div>

            <aside className="hidden rounded-sm border border-border bg-surface p-4 shadow-card lg:sticky lg:top-20 lg:block">
              <p className="eyebrow">Resumen</p>
              <dl className="mt-4 grid gap-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-foreground-secondary">Combinaciones</dt>
                  <dd className="font-semibold tabular-nums">{items.length}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-foreground-secondary">Unidades</dt>
                  <dd className="font-semibold tabular-nums">
                    {cantidadUnidades}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-3">
                  <dt className="font-bold">Total informativo</dt>
                  <dd className="text-2xl font-black tabular-nums text-accent">
                    {total}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-muted">
                Los precios son la referencia guardada al agregar cada producto
                y pueden haber cambiado. Precio y disponibilidad se confirmarán
                al realizar la consulta.
              </p>
              <AccionConsultaWhatsapp
                urlWhatsapp={urlWhatsapp}
                estadoValidacion={estadoValidacion}
                className="mt-4 w-full"
              />
              {!urlWhatsapp ? (
                <p
                  role="status"
                  className="mt-2 text-center text-xs text-muted"
                >
                  {estadoValidacion === "error"
                    ? "Reintentá la validación antes de generar una consulta."
                    : "El número de contacto no está configurado correctamente. Podés conservar el carrito e intentarlo más tarde."}
                </p>
              ) : null}
            </aside>
          </div>
        )}

        <DialogoConfirmacion
          abierto={confirmacion !== null}
          titulo={
            confirmacion?.tipo === "todo"
              ? "¿Vaciar el carrito?"
              : "¿Eliminar esta selección?"
          }
          descripcion={
            confirmacion?.tipo === "todo"
              ? "Se eliminarán todos los productos preparados para consultar."
              : confirmacion?.tipo === "item"
                ? `Se quitará “${confirmacion.nombre}” del carrito.`
                : ""
          }
          textoConfirmar={
            confirmacion?.tipo === "todo" ? "Vaciar carrito" : "Eliminar"
          }
          alCancelar={() => setConfirmacion(null)}
          alConfirmar={() => {
            if (confirmacion?.tipo === "todo") vaciar();
            if (confirmacion?.tipo === "item") eliminar(confirmacion.clave);
            setConfirmacion(null);
          }}
        />
      </Container>
      {items.length > 0 ? (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pt-3 shadow-elevated backdrop-blur-md lg:hidden"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
          aria-label="Resumen y consulta del carrito"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,0.7fr)_minmax(10rem,1.3fr)] items-center gap-3">
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-muted">
                Total estimado
              </p>
              <p className="truncate text-lg font-black tabular-nums text-accent sm:text-xl">
                {total}
              </p>
            </div>
            <AccionConsultaWhatsapp
              urlWhatsapp={urlWhatsapp}
              estadoValidacion={estadoValidacion}
              className="min-h-11 w-full px-3 text-[0.6875rem]"
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
