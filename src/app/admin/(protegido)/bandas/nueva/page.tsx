import type { Metadata } from "next";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { FormularioBanda } from "@/features/bandas/formulario-banda";

export const metadata: Metadata = {
  title: "Nueva temática | Administración",
};

export default function PaginaNuevaBanda() {
  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Nueva temática"
        descripcion="Creá manualmente una temática y completá sus datos avanzados. La carga habitual se realiza desde productos."
        etiqueta="Temáticas"
      />
      <div className="pt-5 sm:pt-6">
        <FormularioBanda />
      </div>
    </>
  );
}
