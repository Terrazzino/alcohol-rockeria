import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { buttonStyles } from "@/components/ui/button";
import { obtenerImagenesPorProducto } from "@/data/imagenes";
import {
  obtenerOpcionesRelacionesProducto,
  obtenerProductoPorId,
} from "@/data/productos";
import { GaleriaImagenesProducto } from "@/features/imagenes/galeria-imagenes-producto";
import { FormularioProducto } from "@/features/productos/formulario-producto";

export const metadata: Metadata = {
  title: "Editar producto | Administración",
};

interface PaginaEditarProductoProps {
  params: Promise<{ id: string }>;
}

export default async function PaginaEditarProducto({
  params,
}: PaginaEditarProductoProps) {
  const { id } = await params;

  if (!z.uuid().safeParse(id).success) notFound();

  const [producto, relaciones, imagenes] = await Promise.all([
    obtenerProductoPorId(id),
    obtenerOpcionesRelacionesProducto(),
    obtenerImagenesPorProducto(id),
  ]);
  if (!producto) notFound();

  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Editar producto"
        descripcion={`Actualizá la información comercial de “${producto.nombre}”.`}
        etiqueta="Productos"
        acciones={
          <Link
            href={`/admin/productos/${producto.id}/imagenes`}
            className={buttonStyles({ variant: "secondary" })}
          >
            Gestionar imágenes
          </Link>
        }
      />
      <div className="pt-5 sm:pt-6">
        <FormularioProducto
          producto={producto}
          cantidadImagenesExistentes={imagenes.length}
          categorias={relaciones.categorias}
          tematicas={relaciones.tematicas}
        />
        <GaleriaImagenesProducto
          key={imagenes
            .map(
              ({ id: imagenId, esPrincipal }) =>
                `${imagenId}:${esPrincipal ? "1" : "0"}`,
            )
            .join("|")}
          productoId={producto.id}
          imagenesIniciales={imagenes}
        />
      </div>
    </>
  );
}
