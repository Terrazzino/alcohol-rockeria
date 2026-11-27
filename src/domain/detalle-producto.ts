import { PATRON_SLUG } from "./slug";

export interface RelacionProductoPublica {
  nombre: string;
  slug: string;
}

export interface ImagenDetalleProducto {
  id: string;
  rutaImagen: string;
  textoAlternativo: string;
}

export interface VarianteDetalleProducto {
  id: string;
  nombre: string;
  precio: string;
  usaPrecioBase: boolean;
}

export interface DetalleProductoPublico {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  precioBase: string;
  categoria: RelacionProductoPublica | null;
  tematica: RelacionProductoPublica | null;
  imagenes: ImagenDetalleProducto[];
  variantes: VarianteDetalleProducto[];
}

export function normalizarSlugProductoPublico(slug: string): string | null {
  const normalizado = slug.trim().toLowerCase();

  return normalizado.length > 0 &&
    normalizado.length <= 160 &&
    PATRON_SLUG.test(normalizado)
    ? normalizado
    : null;
}
