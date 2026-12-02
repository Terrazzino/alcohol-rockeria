import type { ReactNode } from "react";

interface ContenedorFormularioAdminProps {
  titulo?: string;
  descripcion?: string;
  children: ReactNode;
  acciones: ReactNode;
  densidad?: "normal" | "compacta";
}

export function ContenedorFormularioAdmin({
  titulo,
  descripcion,
  children,
  acciones,
  densidad = "normal",
}: ContenedorFormularioAdminProps) {
  const compacto = densidad === "compacta";

  return (
    <section className="rounded-sm border border-border bg-surface shadow-card">
      {titulo || descripcion ? (
        <header
          className={
            compacto
              ? "border-b border-border p-4 sm:p-5"
              : "border-b border-border p-5 sm:p-6"
          }
        >
          {titulo ? (
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-foreground sm:text-2xl">
              {titulo}
            </h2>
          ) : null}
          {descripcion ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-foreground-secondary">
              {descripcion}
            </p>
          ) : null}
        </header>
      ) : null}
      <div
        className={compacto ? "grid gap-4 p-4 sm:p-5" : "grid gap-5 p-5 sm:p-6"}
      >
        {children}
      </div>
      <footer
        className={
          compacto
            ? "flex flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end sm:p-5"
            : "flex flex-col-reverse gap-3 border-t border-border p-5 sm:flex-row sm:justify-end sm:p-6"
        }
      >
        {acciones}
      </footer>
    </section>
  );
}
