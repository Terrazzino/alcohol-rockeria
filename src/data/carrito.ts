import "server-only";

import { ordenImagenesProductoPublicas } from "@/data/orden-imagenes-publicas";
import { reconciliarItemsCarrito, type ItemCarrito } from "@/domain/carrito";
import { obtenerPrecioEfectivo } from "@/domain/variantes";
import { clientePrisma } from "@/lib/prisma";

export async function reconciliarCarritoPersistido(
  items: ItemCarrito[],
): Promise<ReturnType<typeof reconciliarItemsCarrito>> {
  if (items.length === 0) {
    return { items: [], eliminados: [], actualizados: 0 };
  }

  const productos = await clientePrisma.producto.findMany({
    where: {
      id: { in: [...new Set(items.map(({ productoId }) => productoId))] },
      estado: { in: ["ACTIVO", "SIN_STOCK"] },
    },
    select: {
      id: true,
      nombre: true,
      slug: true,
      precioBase: true,
      imagenes: {
        select: { rutaImagen: true, textoAlternativo: true },
        orderBy: ordenImagenesProductoPublicas,
        take: 1,
      },
      variantes: {
        select: { id: true, nombre: true, precioEspecifico: true },
      },
    },
  });
  return reconciliarItemsCarrito(
    items,
    productos.map((producto) => {
      const precioBase = producto.precioBase.toString();
      return {
        id: producto.id,
        slug: producto.slug,
        nombre: producto.nombre,
        precioBase,
        imagen: producto.imagenes[0] ?? null,
        variantes: producto.variantes.map((variante) => ({
          id: variante.id,
          nombre: variante.nombre,
          precio: obtenerPrecioEfectivo(
            precioBase,
            variante.precioEspecifico?.toString() ?? null,
          ).precio,
        })),
      };
    }),
  );
}
