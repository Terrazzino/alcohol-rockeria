import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import {
  obtenerPublicacionProducto,
  formatearPrecioArgentino,
  type EstadoProductoDominio,
  type ProductoListado,
} from "@/domain/productos";
import { AccionesProducto } from "@/features/productos/acciones-producto";

interface ListadoProductosProps {
  productos: ProductoListado[];
}

function EstadoProducto({ estado }: { estado: EstadoProductoDominio }) {
  const publicado = obtenerPublicacionProducto(estado) === "PUBLICADO";
  return (
    <Badge variant={publicado ? "success" : "neutral"}>
      {publicado ? "Publicado" : "Oculto"}
    </Badge>
  );
}

function MiniaturaProducto({ producto }: { producto: ProductoListado }) {
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-sm border border-border bg-background-secondary">
      {producto.imagenPrincipal ? (
        <Image
          src={producto.imagenPrincipal.rutaImagen}
          alt={producto.imagenPrincipal.textoAlternativo}
          fill
          sizes="(max-width: 767px) 72px, 56px"
          className="object-cover"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center px-1 text-center text-[0.625rem] font-bold uppercase tracking-wider text-muted">
          Sin imagen
        </span>
      )}
    </div>
  );
}

export function ListadoProductos({ productos }: ListadoProductosProps) {
  return (
    <section aria-labelledby="titulo-listado-productos">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2
          id="titulo-listado-productos"
          className="font-display text-2xl font-bold uppercase tracking-wide"
        >
          Productos cargados
        </h2>
        <p className="text-sm text-muted">
          {productos.length} {productos.length === 1 ? "producto" : "productos"}
        </p>
      </div>

      <div className="grid gap-3 md:hidden">
        {productos.map((producto) => (
          <article
            key={producto.id}
            className="min-w-0 rounded-sm border border-border bg-surface p-3 shadow-card"
          >
            <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
              <MiniaturaProducto producto={producto} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="min-w-0 break-words font-display text-xl font-bold uppercase leading-tight tracking-wide">
                    {producto.nombre}
                  </h3>
                  <EstadoProducto estado={producto.estado} />
                </div>
                <p className="mt-1.5 text-lg font-bold text-accent">
                  {formatearPrecioArgentino(producto.precioBase)}
                </p>
                <p className="mt-1 text-sm text-foreground-secondary">
                  <span className="font-semibold text-foreground">
                    {producto.categoria.nombre}
                  </span>
                  <span aria-hidden="true"> · </span>
                  {producto.tematica?.nombre ?? "Sin temática"}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
              {producto.destacado ? (
                <Badge variant="accent">Destacado</Badge>
              ) : null}
              <span className="break-all text-xs text-muted">
                /{producto.slug}
              </span>
              {producto.orden !== null ? (
                <span className="ml-auto text-xs text-muted">
                  Orden {producto.orden}
                </span>
              ) : null}
            </div>
            <div className="mt-3">
              <AccionesProducto {...producto} />
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-sm border border-border bg-surface shadow-card md:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead className="bg-surface-raised text-xs uppercase tracking-[0.12em] text-muted">
            <tr>
              <th className="w-[34%] px-3 py-2.5 font-bold">Producto</th>
              <th className="w-[14%] px-3 py-2.5 font-bold">Precio</th>
              <th className="w-[12%] px-3 py-2.5 font-bold">Estado</th>
              <th className="w-[40%] px-3 py-2.5 font-bold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {productos.map((producto) => (
              <tr key={producto.id} className="align-top">
                <td className="px-3 py-3">
                  <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3">
                    <MiniaturaProducto producto={producto} />
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-foreground">
                        {producto.nombre}
                      </p>
                      <p className="mt-1 break-words text-sm text-foreground-secondary">
                        {producto.categoria.nombre}
                        <span aria-hidden="true"> · </span>
                        {producto.tematica?.nombre ?? "Sin temática"}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {producto.destacado ? (
                          <Badge variant="accent">Destacado</Badge>
                        ) : null}
                        <span className="break-all text-xs text-muted">
                          /{producto.slug}
                        </span>
                        {producto.orden !== null ? (
                          <span className="text-xs text-muted">
                            Orden {producto.orden}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-sm font-semibold text-accent">
                  {formatearPrecioArgentino(producto.precioBase)}
                </td>
                <td className="px-3 py-3">
                  <EstadoProducto estado={producto.estado} />
                </td>
                <td className="px-3 py-3">
                  <AccionesProducto {...producto} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
