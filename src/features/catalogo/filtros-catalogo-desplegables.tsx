"use client";

import {
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useState,
} from "react";

const CONSULTA_ESCRITORIO = "(min-width: 64rem)";

export function FiltrosCatalogoDesplegables({
  cantidadFiltrosActivos,
  children,
}: {
  cantidadFiltrosActivos: number;
  children: ReactNode;
}) {
  const [esEscritorio, setEsEscritorio] = useState(false);
  const [abiertoEnMovil, setAbiertoEnMovil] = useState(
    cantidadFiltrosActivos > 0,
  );

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
    const actualizarVista = () => setEsEscritorio(consulta.matches);

    actualizarVista();
    consulta.addEventListener("change", actualizarVista);

    return () => consulta.removeEventListener("change", actualizarVista);
  }, []);

  const manejarAlternancia = (evento: SyntheticEvent<HTMLDetailsElement>) => {
    if (!esEscritorio) {
      setAbiertoEnMovil(evento.currentTarget.open);
    }
  };

  return (
    <details
      className="group"
      open={esEscritorio || abiertoEnMovil}
      onToggle={manejarAlternancia}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm font-bold uppercase tracking-[0.1em] text-foreground marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent group-open:text-accent lg:hidden [&::-webkit-details-marker]:hidden">
        <span>Buscar y filtrar</span>
        <span className="flex items-center gap-2 text-xs">
          {cantidadFiltrosActivos > 0
            ? `${cantidadFiltrosActivos} ${cantidadFiltrosActivos === 1 ? "activo" : "activos"}`
            : "Mostrar"}
          <span
            aria-hidden="true"
            className="text-lg transition-transform group-open:rotate-45"
          >
            +
          </span>
        </span>
      </summary>
      {children}
    </details>
  );
}
