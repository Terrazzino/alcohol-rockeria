import Image from "next/image";
import Link from "next/link";

import { TarjetaProducto } from "@/components/tarjeta-producto";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type {
  TematicaPublica,
  CategoriaPublica,
  CriteriosCatalogo,
  PaginacionCatalogo,
  ProductoPublico,
} from "@/domain/catalogo-publico";
import {
  crearParametrosUrlCatalogo,
  LONGITUD_MAXIMA_BUSQUEDA_CATALOGO,
  tieneCriteriosCatalogoActivos,
} from "@/domain/catalogo-publico";
import { FiltrosCatalogoDesplegables } from "@/features/catalogo/filtros-catalogo-desplegables";

export function CategoriasPublicas({
  categorias,
}: {
  categorias: CategoriaPublica[];
}) {
  if (categorias.length === 0) {
    return (
      <EmptyState
        density="compact"
        title="No hay categorías visibles"
        description="Las categorías cargadas aparecerán aquí cuando estén habilitadas para el catálogo."
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
      {categorias.map((categoria) => (
        <Link
          key={categoria.id}
          href={`/?categoria=${encodeURIComponent(categoria.slug)}#productos`}
          className="group rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          aria-label={`Ver productos de la categoría ${categoria.nombre}`}
        >
          <Card className="relative min-h-32 overflow-hidden bg-surface-raised transition duration-300 group-hover:-translate-y-0.5 group-hover:border-border-strong group-hover:shadow-elevated sm:min-h-40 lg:min-h-48">
            {categoria.urlImagen ? (
              <Image
                src={categoria.urlImagen}
                alt={`Imagen de la categoría ${categoria.nombre}`}
                fill
                unoptimized
                sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                className="object-cover opacity-55 transition duration-500 group-hover:scale-105 group-hover:opacity-70"
              />
            ) : (
              <div className="absolute inset-0 bg-grain opacity-30" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/35 to-transparent" />
            <h3 className="absolute bottom-3 left-3 right-3 break-words font-display text-xl font-bold uppercase leading-none tracking-wide text-foreground sm:bottom-4 sm:left-4 sm:right-4 sm:text-2xl lg:text-3xl">
              {categoria.nombre}
            </h3>
          </Card>
        </Link>
      ))}
    </div>
  );
}

export function TematicasPublicas({
  tematicas,
}: {
  tematicas: TematicaPublica[];
}) {
  if (tematicas.length === 0) {
    return (
      <EmptyState
        density="compact"
        title="No hay temáticas visibles"
        description="Las temáticas habilitadas aparecerán aquí cuando estén cargadas."
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tematicas.map((tematica) => (
        <Link
          key={tematica.id}
          href={`/?tematica=${encodeURIComponent(tematica.slug)}#productos`}
          className="group relative flex min-h-24 items-end overflow-hidden rounded-sm border border-border bg-surface p-3 font-display text-base font-bold uppercase tracking-[0.07em] text-foreground transition duration-300 hover:-translate-y-0.5 hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:min-h-28 sm:p-4 sm:text-lg"
          aria-label={`Ver productos de ${tematica.nombre}`}
        >
          {tematica.urlImagen ? (
            <Image
              src={tematica.urlImagen}
              alt={`Imagen de la temática ${tematica.nombre}`}
              fill
              unoptimized
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
              className="object-cover opacity-35 transition duration-500 group-hover:scale-105 group-hover:opacity-50"
            />
          ) : (
            <div className="absolute inset-0 bg-grain opacity-25" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-background via-background/45 to-transparent" />
          <span className="relative break-words">{tematica.nombre}</span>
        </Link>
      ))}
    </div>
  );
}

export function FiltrosCatalogoPublico({
  tematicas,
  categorias,
  criterios,
  totalResultados,
}: {
  tematicas: TematicaPublica[];
  categorias: CategoriaPublica[];
  criterios: CriteriosCatalogo;
  totalResultados: number;
}) {
  const categoriaActiva = categorias.find(
    ({ slug }) => slug === criterios.categoria,
  );
  const tematicaActiva = tematicas.find(
    ({ slug }) => slug === criterios.tematica,
  );
  const filtrosActivos = [
    criterios.buscar
      ? {
          id: "buscar",
          etiqueta: `Búsqueda: “${criterios.buscar}”`,
          href: enlaceCatalogo({ ...criterios, buscar: "", pagina: 1 }),
        }
      : null,
    categoriaActiva
      ? {
          id: "categoria",
          etiqueta: `Categoría: ${categoriaActiva.nombre}`,
          href: enlaceCatalogo({ ...criterios, categoria: null, pagina: 1 }),
        }
      : null,
    tematicaActiva
      ? {
          id: "tematica",
          etiqueta: `Temática: ${tematicaActiva.nombre}`,
          href: enlaceCatalogo({ ...criterios, tematica: null, pagina: 1 }),
        }
      : null,
  ].filter((filtro): filtro is { id: string; etiqueta: string; href: string } =>
    Boolean(filtro),
  );

  return (
    <div className="mb-5 rounded-sm border border-border bg-surface p-3 shadow-card sm:p-4">
      <FiltrosCatalogoDesplegables
        key={filtrosActivos.length > 0 ? "con-filtros" : "sin-filtros"}
        cantidadFiltrosActivos={filtrosActivos.length}
      >
        <form
          action="/#productos"
          method="get"
          className="grid gap-3 border-t border-border pt-3 lg:grid-cols-[minmax(14rem,1.5fr)_repeat(2,minmax(10rem,1fr))] lg:items-end lg:border-0 lg:pt-0"
        >
          <Input
            id="buscar-catalogo"
            name="buscar"
            type="search"
            label="Buscar productos"
            placeholder="Producto, temática o categoría"
            defaultValue={criterios.buscar}
            maxLength={LONGITUD_MAXIMA_BUSQUEDA_CATALOGO}
            density="compact"
          />
          <Select
            id="categoria-catalogo"
            name="categoria"
            label="Categoría"
            defaultValue={criterios.categoria ?? ""}
            density="compact"
          >
            <option value="">Todas</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.slug}>
                {categoria.nombre}
              </option>
            ))}
          </Select>
          <Select
            id="tematica-catalogo"
            name="tematica"
            label="Temática"
            defaultValue={criterios.tematica ?? ""}
            density="compact"
          >
            <option value="">Todas</option>
            {tematicas.map((tematica) => (
              <option key={tematica.id} value={tematica.slug}>
                {tematica.nombre}
              </option>
            ))}
          </Select>
          <div className="flex flex-col gap-2 sm:flex-row lg:col-span-3">
            <button
              type="submit"
              className={buttonStyles({ className: "w-full sm:w-auto" })}
            >
              Aplicar criterios
            </button>
            {filtrosActivos.length > 0 && (
              <Link
                href="/#productos"
                className={buttonStyles({
                  variant: "secondary",
                  className: "w-full sm:w-auto",
                })}
              >
                Limpiar todos
              </Link>
            )}
          </div>
        </form>
      </FiltrosCatalogoDesplegables>

      <div
        className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3"
        aria-live="polite"
      >
        <p className="mr-1 text-sm font-semibold text-foreground">
          {totalResultados} {totalResultados === 1 ? "resultado" : "resultados"}
        </p>
        {filtrosActivos.map((filtro) => (
          <Link
            key={filtro.id}
            href={filtro.href}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-raised px-3 py-1 text-[0.6875rem] font-bold uppercase leading-none tracking-[0.08em] text-foreground-secondary transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-8 sm:px-2.5"
            aria-label={`Quitar filtro ${filtro.etiqueta}`}
          >
            {filtro.etiqueta}
            <span aria-hidden="true" className="text-base leading-none">
              ×
            </span>
          </Link>
        ))}
        {filtrosActivos.length === 0 && (
          <span className="text-sm text-muted">Sin criterios activos</span>
        )}
      </div>
    </div>
  );
}

function enlaceCatalogo(criterios: CriteriosCatalogo, pagina = 1) {
  const parametros = crearParametrosUrlCatalogo(criterios, pagina);
  return parametros ? `/?${parametros}#productos` : "/#productos";
}

function enlacePagina(criterios: CriteriosCatalogo, pagina: number) {
  return enlaceCatalogo(criterios, pagina);
}

function NavegacionPaginas({
  criterios,
  paginacion,
}: {
  criterios: CriteriosCatalogo;
  paginacion: PaginacionCatalogo;
}) {
  if (paginacion.totalPaginas <= 1) return null;

  return (
    <nav
      className="mt-5 flex flex-col items-center justify-between gap-3 rounded-sm border border-border bg-surface p-3 sm:flex-row sm:px-4"
      aria-label="Paginación del catálogo"
    >
      <p className="text-sm text-foreground-secondary" aria-live="polite">
        Mostrando {paginacion.desde}–{paginacion.hasta} de{" "}
        {paginacion.totalProductos} productos
      </p>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        {paginacion.hayAnterior ? (
          <Link
            href={enlacePagina(criterios, paginacion.paginaActual - 1)}
            className={buttonStyles({
              variant: "secondary",
              size: "sm",
              className: "min-h-11 flex-1 sm:min-h-10 sm:flex-none",
            })}
          >
            Anterior
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={buttonStyles({
              variant: "secondary",
              size: "sm",
              className: "min-h-11 flex-1 opacity-45 sm:min-h-10 sm:flex-none",
            })}
          >
            Anterior
          </span>
        )}
        <span className="inline-flex min-h-10 items-center px-2 text-sm font-semibold">
          {paginacion.paginaActual} / {paginacion.totalPaginas}
        </span>
        {paginacion.haySiguiente ? (
          <Link
            href={enlacePagina(criterios, paginacion.paginaActual + 1)}
            className={buttonStyles({
              variant: "secondary",
              size: "sm",
              className: "min-h-11 flex-1 sm:min-h-10 sm:flex-none",
            })}
          >
            Siguiente
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={buttonStyles({
              variant: "secondary",
              size: "sm",
              className: "min-h-11 flex-1 opacity-45 sm:min-h-10 sm:flex-none",
            })}
          >
            Siguiente
          </span>
        )}
      </div>
    </nav>
  );
}

export function ProductosPublicos({
  criterios,
  productos,
  paginacion,
}: {
  criterios: CriteriosCatalogo;
  productos: ProductoPublico[];
  paginacion: PaginacionCatalogo;
}) {
  if (productos.length === 0) {
    const hayCriterios = tieneCriteriosCatalogoActivos(criterios);

    return (
      <EmptyState
        density="compact"
        title={
          hayCriterios
            ? "No encontramos coincidencias"
            : "No hay productos publicados"
        }
        description={
          hayCriterios
            ? "Probá con otros términos o restablecé los filtros del catálogo."
            : "El catálogo mostrará productos cuando estén publicados."
        }
        action={
          hayCriterios ? (
            <Link
              href="/#productos"
              className={buttonStyles({ variant: "secondary" })}
            >
              Restablecer criterios
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      <div className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        {productos.map((producto) => (
          <TarjetaProducto key={producto.id} producto={producto} />
        ))}
      </div>
      <NavegacionPaginas criterios={criterios} paginacion={paginacion} />
    </>
  );
}
