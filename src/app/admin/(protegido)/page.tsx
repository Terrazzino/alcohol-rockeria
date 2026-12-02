import type { Metadata } from "next";
import Link from "next/link";

import { EncabezadoPaginaAdmin } from "@/components/admin/encabezado-pagina-admin";
import { IconoAdmin } from "@/components/admin/icono-admin";
import type { NombreIconoAdmin } from "@/features/admin/navegacion-admin";
import { exigirAdministradorActivo } from "@/features/autenticacion/sesion";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Panel de administración | Alcohol Rockería",
};

const accionesPrincipales: readonly {
  titulo: string;
  descripcion: string;
  href: string;
  icono: NombreIconoAdmin;
  principal?: boolean;
}[] = [
  {
    titulo: "Nuevo producto",
    descripcion: "Cargá información, categoría, temática y talles.",
    href: "/admin/productos/nuevo",
    icono: "productos",
    principal: true,
  },
  {
    titulo: "Gestionar catálogo",
    descripcion: "Revisá productos, publicación, imágenes y talles.",
    href: "/admin/productos",
    icono: "productos",
  },
  {
    titulo: "Configuración de la tienda",
    descripcion: "Actualizá los datos públicos y de contacto del comercio.",
    href: "/admin/configuracion",
    icono: "configuracion",
  },
];

export default async function PanelAdministracion() {
  const administrador = await exigirAdministradorActivo();
  const nombreVisible = administrador.nombre?.split(" ")[0] ?? "Administrador";

  return (
    <>
      <EncabezadoPaginaAdmin
        titulo="Resumen"
        descripcion="Accedé rápidamente a las tareas más frecuentes del catálogo."
        etiqueta={`Hola, ${nombreVisible}`}
      />

      <section className="pt-5 sm:pt-6" aria-labelledby="acciones-panel">
        <h2 id="acciones-panel" className="sr-only">
          Acciones principales
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {accionesPrincipales.map((accion) => (
            <Link
              key={accion.titulo}
              href={accion.href}
              className={cn(
                "group flex min-h-32 flex-col rounded-sm border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                accion.principal
                  ? "border-accent bg-accent text-accent-foreground hover:bg-accent-strong"
                  : "border-border bg-surface hover:border-accent hover:bg-surface-raised",
              )}
            >
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-sm border",
                  accion.principal
                    ? "border-accent-foreground/20 bg-accent-foreground/10"
                    : "border-accent/30 bg-accent-soft text-accent",
                )}
              >
                <IconoAdmin nombre={accion.icono} className="size-5" />
              </span>
              <span className="mt-3">
                <span className="block font-display text-lg font-bold uppercase tracking-wide">
                  {accion.titulo}
                </span>
                <span
                  className={cn(
                    "mt-1 block text-sm leading-5",
                    accion.principal
                      ? "text-accent-foreground/75"
                      : "text-foreground-secondary",
                  )}
                >
                  {accion.descripcion}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
