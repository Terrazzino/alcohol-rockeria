import type { Metadata } from "next";
import Link from "next/link";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { EstadoVacioAdmin } from "@/components/admin/estado-vacio-admin";
import { buttonStyles } from "@/components/ui/button";
import { obtenerBandas } from "@/data/bandas";
import { ListadoBandas } from "@/features/bandas/listado-bandas";

export const metadata: Metadata = { title: "Temáticas | Administración" };

interface PaginaBandasProps {
  searchParams: Promise<{ resultado?: string | string[] }>;
}

const mensajesResultado: Record<string, string> = {
  creada: "La temática se creó correctamente.",
  actualizada: "La temática se actualizó correctamente.",
};

export default async function PaginaBandas({
  searchParams,
}: PaginaBandasProps) {
  const [bandas, parametros] = await Promise.all([
    obtenerBandas(),
    searchParams,
  ]);
  const resultado = Array.isArray(parametros.resultado)
    ? parametros.resultado[0]
    : parametros.resultado;
  const mensaje = resultado ? mensajesResultado[resultado] : undefined;

  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Temáticas"
        descripcion="Consultá y mantené las bandas, equipos y otras temáticas creadas habitualmente desde los productos."
        etiqueta="Catálogo"
        acciones={
          <Link href="/admin/bandas/nueva" className={buttonStyles()}>
            Crear temática manualmente
          </Link>
        }
      />

      {mensaje ? (
        <p
          role="status"
          className="mt-4 rounded-sm border border-success/40 bg-success-soft p-3 text-sm text-success"
        >
          {mensaje}
        </p>
      ) : null}

      <div className="pt-5 sm:pt-6">
        {bandas.length === 0 ? (
          <EstadoVacioAdmin
            titulo="No hay temáticas todavía"
            descripcion="Las temáticas se crean normalmente al cargar productos; también podés crear una manualmente para completar sus datos avanzados."
            accion={
              <Link href="/admin/bandas/nueva" className={buttonStyles()}>
                Crear temática manualmente
              </Link>
            }
          />
        ) : (
          <ListadoBandas bandas={bandas} />
        )}
      </div>
    </>
  );
}
