import type { Metadata } from "next";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { EstadoVacioAdmin } from "@/components/admin/estado-vacio-admin";
import { obtenerOpcionesGestionPrecios } from "@/data/precios";
import {
  GestorPrecios,
  ListadoEdicionIndividual,
} from "@/features/precios/gestor-precios";

export const metadata: Metadata = { title: "Precios | Administración" };

interface PaginaPreciosProps {
  searchParams: Promise<{
    resultado?: string | string[];
    cantidad?: string | string[];
  }>;
}

export default async function PaginaPrecios({
  searchParams,
}: PaginaPreciosProps) {
  const [opciones, parametros] = await Promise.all([
    obtenerOpcionesGestionPrecios(),
    searchParams,
  ]);
  const resultado = Array.isArray(parametros.resultado)
    ? parametros.resultado[0]
    : parametros.resultado;
  const cantidadRaw = Array.isArray(parametros.cantidad)
    ? parametros.cantidad[0]
    : parametros.cantidad;
  const cantidad = Number.parseInt(cantidadRaw ?? "", 10);

  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Precios"
        descripcion="Editá un producto o prepará una actualización masiva con vista previa."
        etiqueta="Gestión"
      />

      {resultado === "actualizados" && Number.isSafeInteger(cantidad) ? (
        <p
          role="status"
          className="mt-4 rounded-sm border border-success/40 bg-success-soft p-3 text-sm text-success"
        >
          Los precios de {cantidad} {cantidad === 1 ? "producto" : "productos"}{" "}
          se actualizaron correctamente.
        </p>
      ) : null}

      <div className="pt-4">
        {opciones.productos.length === 0 ? (
          <EstadoVacioAdmin
            titulo="No hay productos para actualizar"
            descripcion="Creá productos antes de utilizar la gestión individual o masiva de precios."
          />
        ) : (
          <>
            <section className="rounded-sm border border-border bg-surface p-4 shadow-card sm:p-5">
              <div className="mb-4 border-b border-border pb-4">
                <p className="eyebrow">Actualización masiva</p>
                <h2 className="mt-1.5 font-display text-xl font-bold uppercase tracking-wide sm:text-2xl">
                  Preparar variación
                </h2>
                <p className="mt-1.5 max-w-3xl text-sm leading-5 text-foreground-secondary">
                  La regla redondea al centavo más cercano; en caso de empate,
                  redondea hacia arriba. Nada se guarda antes de revisar y
                  confirmar la vista previa.
                </p>
              </div>
              <GestorPrecios opciones={opciones} />
            </section>
            <ListadoEdicionIndividual opciones={opciones} />
          </>
        )}
      </div>
    </>
  );
}
