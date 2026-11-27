import "server-only";

import type {
  DetalleProductoPublico,
  VarianteDetalleProducto,
} from "@/domain/detalle-producto";
import { obtenerPrecioEfectivo } from "@/domain/variantes";
import { ordenImagenesProductoPublicas } from "@/data/orden-imagenes-publicas";
import { clientePrisma } from "@/lib/prisma";

function mapearVariante(
  precioBase: string,
  variante: {
    id: string;
    nombre: string;
    precioEspecifico: { toString(): string } | null;
  },
): VarianteDetalleProducto {
  const precio = obtenerPrecioEfectivo(
    precioBase,
    variante.precioEspecifico?.toString() ?? null,
  );

  return {
    id: variante.id,
    nombre: variante.nombre,
    precio: precio.precio,
    usaPrecioBase: precio.usaPrecioBase,
  };
}

export async function obtenerDetalleProductoPublico(
  slug: string,
): Promise<DetalleProductoPublico | null> {
  const producto = await clientePrisma.producto.findFirst({
    where: { slug, estado: { in: ["ACTIVO", "SIN_STOCK"] } },
    select: {
      id: true,
      nombre: true,
      slug: true,
      descripcion: true,
      precioBase: true,
      categoria: {
        select: { nombre: true, slug: true, estaVisible: true },
      },
      banda: {
        select: { nombre: true, slug: true, estaVisible: true },
      },
      imagenes: {
        select: {
          id: true,
          rutaImagen: true,
          textoAlternativo: true,
        },
        orderBy: ordenImagenesProductoPublicas,
      },
      variantes: {
        select: {
          id: true,
          nombre: true,
          precioEspecifico: true,
        },
        orderBy: [{ orden: "asc" }, { nombre: "asc" }, { id: "asc" }],
      },
    },
  });

  if (!producto) return null;
  const precioBase = producto.precioBase.toString();

  return {
    id: producto.id,
    nombre: producto.nombre,
    slug: producto.slug,
    descripcion: producto.descripcion,
    precioBase,
    categoria: producto.categoria.estaVisible
      ? {
          nombre: producto.categoria.nombre,
          slug: producto.categoria.slug,
        }
      : null,
    tematica: producto.banda?.estaVisible
      ? { nombre: producto.banda.nombre, slug: producto.banda.slug }
      : null,
    imagenes: producto.imagenes,
    variantes: producto.variantes.map((variante) =>
      mapearVariante(precioBase, variante),
    ),
  };
}
