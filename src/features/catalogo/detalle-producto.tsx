import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { DetalleProductoPublico } from "@/domain/detalle-producto";
import { formatearPrecioArgentino } from "@/domain/productos";
import { SelectorCarritoProducto } from "@/features/carrito/selector-carrito-producto";
import { GaleriaProducto } from "@/features/catalogo/galeria-producto";

export function DetalleProducto({
  producto,
  numeroWhatsapp,
}: {
  producto: DetalleProductoPublico;
  numeroWhatsapp: string | null;
}) {
  return (
    <main id="contenido-principal" className="flex-1 py-6 sm:py-8 lg:py-12">
      <Container>
        <Link
          href="/#productos"
          className={buttonStyles({ variant: "ghost", size: "sm" })}
        >
          <span aria-hidden="true">←</span>
          Volver al catálogo
        </Link>

        <div className="mt-4 grid min-w-0 gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(18rem,0.95fr)] md:items-start lg:gap-8">
          <GaleriaProducto
            imagenes={producto.imagenes}
            nombre={producto.nombre}
          />

          <article className="min-w-0 md:sticky md:top-20">
            <div className="flex flex-wrap gap-2">
              {producto.categoria && <Badge>{producto.categoria.nombre}</Badge>}
              {producto.tematica && (
                <Badge variant="accent">{producto.tematica.nombre}</Badge>
              )}
            </div>

            <h1 className="mt-3 break-words font-display text-3xl font-bold uppercase leading-none tracking-wide text-foreground sm:text-4xl lg:text-5xl">
              {producto.nombre}
            </h1>
            <p className="mt-3 text-2xl font-black tabular-nums text-accent sm:text-3xl">
              {formatearPrecioArgentino(producto.precioBase)}
            </p>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-muted">
              Precio base
            </p>

            <div className="mt-4 border-t border-border pt-4">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide">
                Descripción
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-foreground-secondary sm:text-base">
                {producto.descripcion}
              </p>
            </div>

            <SelectorCarritoProducto
              producto={producto}
              numeroWhatsapp={numeroWhatsapp}
            />
          </article>
        </div>
      </Container>
    </main>
  );
}
