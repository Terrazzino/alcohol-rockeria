export type NombreIconoAdmin =
  | "dashboard"
  | "categorias"
  | "bandas"
  | "productos"
  | "variantes"
  | "imagenes"
  | "precios"
  | "configuracion";

export interface SeccionNavegacionAdmin {
  etiqueta: string;
  href: string;
  icono: NombreIconoAdmin;
  descripcion: string;
}

export interface GrupoNavegacionAdmin {
  etiqueta: string;
  secciones: readonly SeccionNavegacionAdmin[];
}

export const gruposNavegacionAdmin: readonly GrupoNavegacionAdmin[] = [
  {
    etiqueta: "Principal",
    secciones: [
      {
        etiqueta: "Resumen",
        href: "/admin",
        icono: "dashboard",
        descripcion: "Acciones principales del panel.",
      },
    ],
  },
  {
    etiqueta: "Catálogo",
    secciones: [
      {
        etiqueta: "Productos",
        href: "/admin/productos",
        icono: "productos",
        descripcion: "Información y publicación del catálogo.",
      },
      {
        etiqueta: "Categorías",
        href: "/admin/categorias",
        icono: "categorias",
        descripcion: "Organización principal del catálogo.",
      },
      {
        etiqueta: "Temáticas",
        href: "/admin/bandas",
        icono: "bandas",
        descripcion: "Bandas, equipos y otras temáticas.",
      },
    ],
  },
  {
    etiqueta: "Gestión",
    secciones: [
      {
        etiqueta: "Precios",
        href: "/admin/precios",
        icono: "precios",
        descripcion: "Edición individual y actualizaciones masivas.",
      },
    ],
  },
  {
    etiqueta: "Tienda",
    secciones: [
      {
        etiqueta: "Configuración",
        href: "/admin/configuracion",
        icono: "configuracion",
        descripcion: "Datos públicos del comercio.",
      },
    ],
  },
] as const;

export const seccionesNavegacionAdmin = gruposNavegacionAdmin.flatMap(
  ({ secciones }) => secciones,
);

export function esRutaAdminActiva(rutaActual: string, href: string) {
  if (href === "/admin") {
    return rutaActual === href;
  }

  return rutaActual === href || rutaActual.startsWith(`${href}/`);
}
