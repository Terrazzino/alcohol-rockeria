import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

interface EncabezadoPaginaAdminProps {
  titulo: string;
  descripcion: string;
  etiqueta?: string;
  acciones?: ReactNode;
  className?: string;
}

export function EncabezadoPaginaAdmin({
  titulo,
  descripcion,
  etiqueta = "Administración",
  acciones,
  className,
}: EncabezadoPaginaAdminProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 max-w-3xl">
        <p className="eyebrow">{etiqueta}</p>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase leading-none tracking-[0.035em] text-foreground sm:text-4xl">
          {titulo}
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-6 text-foreground-secondary">
          {descripcion}
        </p>
      </div>
      {acciones ? <div className="shrink-0">{acciones}</div> : null}
    </header>
  );
}
