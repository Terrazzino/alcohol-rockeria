import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ProductoPublico } from "@/domain/catalogo-publico";
import { formatearPrecioArgentino } from "@/domain/productos";

export function TarjetaProducto({ producto }: { producto: ProductoPublico }) {
  return (
    <Card className="group flex min-w-0 flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated">
      <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-border via-surface to-background">
        <div className="absolute inset-0 bg-grain opacity-30" />
        {producto.imagen ? (
          <Image
            src={producto.imagen.rutaImagen}
            alt={producto.imagen.textoAlternativo}
            fill
            sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 25vw"
            className="object-contain p-2.5 transition duration-500 group-hover:scale-[1.03] sm:p-3"
          />
        ) : (
          <div
            role="img"
            aria-label={`El producto ${producto.nombre} no tiene imagen cargada`}
            className="relative flex size-full items-center justify-center"
          >
            <span className="font-display text-4xl font-bold uppercase text-border-strong sm:text-5xl">
              AR
            </span>
          </div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5 sm:left-3 sm:top-3">
          {producto.destacado && <Badge variant="accent">Destacado</Badge>}
        </div>
      </div>
      <div className="grid flex-1 content-start gap-2.5 p-3 sm:p-4">
        <div className="min-w-0">
          {producto.tematica && (
            <p className="mb-1 truncate text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-accent">
              {producto.tematica.nombre}
            </p>
          )}
          <h3 className="line-clamp-2 font-display text-base font-bold uppercase leading-tight tracking-wide text-foreground sm:text-lg">
            {producto.nombre}
          </h3>
        </div>
        <p className="mt-auto text-base font-bold tabular-nums text-foreground sm:text-lg">
          {formatearPrecioArgentino(producto.precioBase)}
        </p>
        <Link
          href={`/productos/${producto.slug}`}
          className={buttonStyles({
            variant: "secondary",
            size: "sm",
            className: "mt-auto min-h-11 w-full px-2 sm:min-h-10",
          })}
          aria-label={`Ver detalle de ${producto.nombre}`}
        >
          Ver detalle
        </Link>
      </div>
    </Card>
  );
}
