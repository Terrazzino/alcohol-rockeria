import type { Metadata } from "next";
import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { obtenerOpcionesRelacionesProducto } from "@/data/productos";
import { FormularioProducto } from "@/features/productos/formulario-producto";

export const metadata: Metadata = {
  title: "Nuevo producto | Administración",
};

export default async function PaginaNuevoProducto() {
  const { categorias, tematicas } = await obtenerOpcionesRelacionesProducto();

  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Nuevo producto"
        descripcion="Cargá la información comercial, la categoría, la temática opcional y sus talles."
        etiqueta="Productos"
      />
      <div className="pt-5 sm:pt-6">
        <FormularioProducto
          idCreacion={crypto.randomUUID()}
          categorias={categorias}
          tematicas={tematicas}
        />
      </div>
    </>
  );
}
