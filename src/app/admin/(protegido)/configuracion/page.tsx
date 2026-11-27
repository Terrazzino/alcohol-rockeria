import type { Metadata } from "next";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { obtenerConfiguracionTienda } from "@/data/configuracion-tienda";
import { FormularioConfiguracion } from "@/features/configuracion/formulario-configuracion";

export const metadata: Metadata = { title: "Configuración | Administración" };

export default async function PaginaConfiguracion() {
  const configuracion = await obtenerConfiguracionTienda();

  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Configuración"
        descripcion="Editá cada grupo de datos de la tienda de forma independiente."
        etiqueta="Comercio"
      />

      {!configuracion ? (
        <p className="mt-4 rounded-sm border border-accent/40 bg-accent-soft p-3 text-sm text-foreground-secondary">
          El primer guardado creará la configuración de la tienda.
        </p>
      ) : null}

      <div className="pt-4">
        <FormularioConfiguracion configuracion={configuracion} />
      </div>
    </>
  );
}
