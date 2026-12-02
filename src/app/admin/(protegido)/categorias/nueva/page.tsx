import type { Metadata } from "next";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { FormularioCategoria } from "@/features/categorias/formulario-categoria";

export const metadata: Metadata = {
  title: "Nueva categoría | Administración",
};

export default function PaginaNuevaCategoria() {
  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Nueva categoría"
        descripcion="Creá manualmente una categoría y completá sus datos avanzados. La carga habitual se realiza desde productos."
        etiqueta="Categorías"
      />
      <div className="pt-5 sm:pt-6">
        <FormularioCategoria />
      </div>
    </>
  );
}
