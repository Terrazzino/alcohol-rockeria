"use client";

import Image from "next/image";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import {
  TAMANO_MAXIMO_IMAGEN_MB,
  TIPOS_IMAGEN_PERMITIDOS,
  resumirEstadosCargaImagenes,
  validarArchivoImagen,
  type EstadoCargaImagen,
} from "@/domain/imagenes";
import {
  accionSubirImagenIntegrada,
  type ResultadoCargaImagenIntegrada,
} from "@/features/imagenes/acciones";

interface CargaImagenCliente {
  id: string;
  archivo: File;
  previewUrl: string;
  remoteUrl?: string;
  textoAlternativo: string;
  orden: number;
  esPrincipal: boolean;
  estado: EstadoCargaImagen;
  error?: string;
}

export interface ResumenCargaImagenes {
  total: number;
  guardadas: number;
  fallidas: number;
  pendientes: number;
}

export interface GestorImagenesProductoHandle {
  validar: () => boolean;
  subirPendientes: (productoId: string) => Promise<ResumenCargaImagenes>;
  tienePendientes: () => boolean;
}

interface GestorImagenesProductoProps {
  nombreProducto: string;
  cantidadImagenesExistentes: number;
  productoIdDisponible?: string;
  onResultado?: (resumen: ResumenCargaImagenes) => void;
}

function resumir(cargas: CargaImagenCliente[]): ResumenCargaImagenes {
  return resumirEstadosCargaImagenes(cargas.map(({ estado }) => estado));
}

export const GestorImagenesProducto = forwardRef<
  GestorImagenesProductoHandle,
  GestorImagenesProductoProps
>(function GestorImagenesProducto(
  {
    nombreProducto,
    cantidadImagenesExistentes,
    productoIdDisponible,
    onResultado,
  },
  ref,
) {
  const [cargas, setCargas] = useState<CargaImagenCliente[]>([]);
  const cargasRef = useRef(cargas);

  function actualizarCargas(
    actualizador: (actuales: CargaImagenCliente[]) => CargaImagenCliente[],
  ) {
    const siguientes = actualizador(cargasRef.current);
    cargasRef.current = siguientes;
    setCargas(siguientes);
  }

  useEffect(() => {
    return () => {
      for (const carga of cargasRef.current) {
        if (carga.previewUrl) URL.revokeObjectURL(carga.previewUrl);
      }
    };
  }, []);

  function validar() {
    let valido = true;
    actualizarCargas((actuales) =>
      actuales.map((carga) => {
        if (carga.estado === "guardada") return carga;
        const errorArchivo = validarArchivoImagen(carga.archivo);
        const texto = carga.textoAlternativo.trim();
        const errorTexto =
          texto.length === 0
            ? "Ingresá el texto alternativo."
            : texto.length > 240
              ? "El texto alternativo no puede superar 240 caracteres."
              : undefined;
        const error = errorArchivo ?? errorTexto;
        if (error) valido = false;
        return { ...carga, error };
      }),
    );
    return valido;
  }

  async function subirPendientes(productoId: string) {
    if (!validar()) return resumir(cargasRef.current);

    const candidatas = cargasRef.current.filter(
      ({ estado }) => estado === "pendiente" || estado === "error",
    );
    for (const cargaInicial of candidatas) {
      actualizarCargas((actuales) =>
        actuales.map((carga) =>
          carga.id === cargaInicial.id
            ? { ...carga, estado: "subiendo", error: undefined }
            : carga,
        ),
      );

      const carga = cargasRef.current.find(({ id }) => id === cargaInicial.id);
      if (!carga) continue;
      const formulario = new FormData();
      formulario.set("archivo", carga.archivo);
      formulario.set("textoAlternativo", carga.textoAlternativo.trim());
      formulario.set("orden", String(carga.orden));
      if (carga.esPrincipal) formulario.set("esPrincipal", "on");

      let resultado: ResultadoCargaImagenIntegrada;
      try {
        resultado = await accionSubirImagenIntegrada(
          productoId,
          carga.id,
          formulario,
        );
      } catch {
        resultado = {
          exito: false,
          mensaje:
            "Se interrumpió la comunicación. El producto está guardado y podés reintentar esta imagen.",
        };
      }
      actualizarCargas((actuales) =>
        actuales.map((actual) => {
          if (actual.id !== carga.id) return actual;
          if (!resultado.exito || !resultado.imagen) {
            return {
              ...actual,
              estado: "error",
              error: resultado.mensaje,
            };
          }
          URL.revokeObjectURL(actual.previewUrl);
          return {
            ...actual,
            previewUrl: "",
            remoteUrl: resultado.imagen.rutaImagen,
            estado: "guardada",
            error: undefined,
          };
        }),
      );
    }

    return resumir(cargasRef.current);
  }

  useImperativeHandle(ref, () => ({
    validar,
    subirPendientes,
    tienePendientes: () =>
      cargasRef.current.some(({ estado }) => estado !== "guardada"),
  }));

  const resumen = resumir(cargas);
  const procesando = cargas.some(({ estado }) => estado === "subiendo");

  return (
    <section
      aria-labelledby="titulo-imagenes-producto"
      className="rounded-sm border border-border bg-background-secondary p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="titulo-imagenes-producto"
            className="font-display text-xl font-bold uppercase tracking-wide"
          >
            Imágenes
          </h2>
          <p className="mt-1 text-sm leading-5 text-foreground-secondary">
            JPEG, PNG, WebP o AVIF. Hasta {TAMANO_MAXIMO_IMAGEN_MB} MB por
            archivo.
          </p>
        </div>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface px-4 text-xs font-bold uppercase tracking-[0.12em] transition-colors hover:border-accent hover:text-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          Seleccionar imágenes
          <input
            type="file"
            multiple
            accept={TIPOS_IMAGEN_PERMITIDOS.join(",")}
            className="sr-only"
            onChange={(evento) => {
              const archivos = Array.from(evento.target.files ?? []);
              actualizarCargas((actuales) => {
                const firmas = new Set(
                  actuales.map(
                    ({ archivo }) =>
                      `${archivo.name}:${archivo.size}:${archivo.lastModified}`,
                  ),
                );
                const nuevas = archivos.flatMap((archivo, indice) => {
                  const firma = `${archivo.name}:${archivo.size}:${archivo.lastModified}`;
                  if (firmas.has(firma)) return [];
                  firmas.add(firma);
                  const sinPrincipal =
                    cantidadImagenesExistentes === 0 &&
                    !actuales.some(({ esPrincipal }) => esPrincipal) &&
                    indice === 0;
                  return [
                    {
                      id: crypto.randomUUID(),
                      archivo,
                      previewUrl: URL.createObjectURL(archivo),
                      textoAlternativo: nombreProducto.trim()
                        ? `${nombreProducto.trim()} - imagen ${actuales.length + indice + 1}`
                        : "",
                      orden:
                        cantidadImagenesExistentes + actuales.length + indice,
                      esPrincipal: sinPrincipal,
                      estado: "pendiente" as const,
                    },
                  ];
                });
                return [...actuales, ...nuevas];
              });
              evento.target.value = "";
            }}
          />
        </label>
      </div>

      {cargas.length === 0 ? (
        <p className="mt-3 rounded-sm border border-dashed border-border px-3 py-3 text-sm text-muted">
          Podés guardar el producto sin imágenes o seleccionar varias ahora.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {cargas.map((carga, indice) => (
            <article
              key={carga.id}
              className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-sm border border-border bg-surface p-3"
            >
              <div className="relative aspect-square overflow-hidden rounded-sm border border-border bg-background">
                <Image
                  src={carga.remoteUrl ?? carga.previewUrl}
                  alt=""
                  fill
                  unoptimized={!carga.remoteUrl}
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted">
                  {carga.archivo.name}
                </p>
                <label
                  htmlFor={`alt-${carga.id}`}
                  className="mt-2 block text-sm font-semibold"
                >
                  Texto alternativo
                </label>
                <input
                  id={`alt-${carga.id}`}
                  value={carga.textoAlternativo}
                  maxLength={240}
                  disabled={carga.estado === "guardada" || procesando}
                  onChange={(evento) =>
                    actualizarCargas((actuales) =>
                      actuales.map((actual) =>
                        actual.id === carga.id
                          ? {
                              ...actual,
                              textoAlternativo: evento.target.value,
                              error: undefined,
                            }
                          : actual,
                      ),
                    )
                  }
                  aria-invalid={Boolean(carga.error)}
                  className="mt-1 min-h-11 w-full rounded-sm border border-border bg-background-secondary px-3 text-base focus:border-accent focus:outline-2 focus:outline-offset-2 focus:outline-accent sm:min-h-10 sm:text-sm"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={carga.esPrincipal}
                      disabled={carga.estado === "guardada" || procesando}
                      onChange={(evento) =>
                        actualizarCargas((actuales) =>
                          actuales.map((actual) => ({
                            ...actual,
                            esPrincipal:
                              actual.id === carga.id
                                ? evento.target.checked
                                : evento.target.checked
                                  ? false
                                  : actual.esPrincipal,
                          })),
                        )
                      }
                      className="size-5 accent-accent"
                    />
                    Principal
                  </label>
                  {carga.estado !== "guardada" ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-auto min-h-11 px-3"
                      disabled={procesando}
                      onClick={() => {
                        if (carga.previewUrl)
                          URL.revokeObjectURL(carga.previewUrl);
                        actualizarCargas((actuales) =>
                          actuales.filter(({ id }) => id !== carga.id),
                        );
                      }}
                    >
                      Quitar
                    </Button>
                  ) : null}
                </div>
                <p
                  role={carga.estado === "error" ? "alert" : "status"}
                  className={`mt-1 text-xs ${
                    carga.estado === "error"
                      ? "text-error-light"
                      : carga.estado === "guardada"
                        ? "text-success"
                        : "text-muted"
                  }`}
                >
                  {carga.error ??
                    (carga.estado === "subiendo"
                      ? "Subiendo…"
                      : carga.estado === "guardada"
                        ? "Guardada"
                        : `Pendiente ${indice + 1}`)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {cargas.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p aria-live="polite" className="text-sm text-foreground-secondary">
            {resumen.guardadas} de {resumen.total} guardadas
            {resumen.fallidas > 0 ? ` · ${resumen.fallidas} con error` : ""}
          </p>
          {productoIdDisponible && resumen.fallidas > 0 ? (
            <Button
              type="button"
              variant="secondary"
              disabled={procesando}
              onClick={() =>
                void subirPendientes(productoIdDisponible).then((resultado) =>
                  onResultado?.(resultado),
                )
              }
            >
              Reintentar fallidas
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
});
