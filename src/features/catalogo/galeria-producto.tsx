"use client";

import Image from "next/image";
import { useState } from "react";

import type { ImagenDetalleProducto } from "@/domain/detalle-producto";

function SinImagen({ nombre }: { nombre: string }) {
  return (
    <div
      role="img"
      aria-label={`El producto ${nombre} no tiene imágenes cargadas`}
      className="flex aspect-square items-center justify-center rounded-sm border border-border bg-gradient-to-br from-border via-surface to-background"
    >
      <span className="font-display text-6xl font-bold uppercase text-border-strong">
        AR
      </span>
    </div>
  );
}

export function GaleriaProducto({
  imagenes,
  nombre,
}: {
  imagenes: ImagenDetalleProducto[];
  nombre: string;
}) {
  const [imagenActivaId, setImagenActivaId] = useState(imagenes[0]?.id ?? null);
  const imagenActiva =
    imagenes.find((imagen) => imagen.id === imagenActivaId) ?? imagenes[0];

  return (
    <section aria-labelledby="titulo-galeria-producto" className="min-w-0">
      <h2 id="titulo-galeria-producto" className="sr-only">
        Galería de {nombre}
      </h2>
      {!imagenActiva ? (
        <SinImagen nombre={nombre} />
      ) : (
        <>
          <div className="relative aspect-square overflow-hidden rounded-sm border border-border bg-background-secondary">
            <Image
              key={imagenActiva.id}
              src={imagenActiva.rutaImagen}
              alt={imagenActiva.textoAlternativo}
              fill
              sizes="(max-width: 1023px) 100vw, 55vw"
              className="object-contain p-3 sm:p-4"
              priority
            />
          </div>
          {imagenes.length > 1 ? (
            <ul
              className="scrollbar-admin mt-2.5 flex gap-2 overflow-x-auto pb-1"
              aria-label="Seleccionar imagen del producto"
            >
              {imagenes.map((imagen, indice) => {
                const activa = imagen.id === imagenActiva.id;
                return (
                  <li key={imagen.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setImagenActivaId(imagen.id)}
                      aria-label={`Mostrar imagen ${indice + 1} de ${nombre}`}
                      aria-pressed={activa}
                      className={`relative block size-16 overflow-hidden rounded-sm border bg-background-secondary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:size-18 ${
                        activa
                          ? "border-accent ring-1 ring-accent"
                          : "border-border hover:border-border-strong"
                      }`}
                    >
                      <Image
                        src={imagen.rutaImagen}
                        alt=""
                        fill
                        sizes="72px"
                        className="object-contain p-1.5"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </>
      )}
    </section>
  );
}
