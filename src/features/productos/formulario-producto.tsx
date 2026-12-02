"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { ContenedorFormularioAdmin } from "@/components/admin/contenedor-formulario-admin";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ESTADOS_PUBLICACION_PRODUCTO,
  ETIQUETAS_PUBLICACION_PRODUCTO,
  obtenerPublicacionProducto,
  type OpcionRelacionProducto,
  type ProductoEditable,
} from "@/domain/productos";
import { generarSlug } from "@/domain/slug";
import {
  accionActualizarProducto,
  accionCrearProducto,
  type EstadoFormularioProducto,
} from "@/features/productos/acciones";
import {
  GestorImagenesProducto,
  type GestorImagenesProductoHandle,
  type ResumenCargaImagenes,
} from "@/features/productos/gestor-imagenes-producto";

interface FormularioProductoProps {
  producto?: ProductoEditable;
  idCreacion?: string;
  cantidadImagenesExistentes?: number;
  categorias: OpcionRelacionProducto[];
  tematicas: OpcionRelacionProducto[];
}

const estadoInicial: EstadoFormularioProducto = {};

interface FilaTalle {
  clave: string;
  id: string | null;
  nombre: string;
  sku: string | null;
  precioEspecifico: string | null;
  tieneDatosAdicionales: boolean;
}

export function FormularioProducto({
  producto,
  idCreacion,
  cantidadImagenesExistentes = 0,
  categorias,
  tematicas,
}: FormularioProductoProps) {
  const router = useRouter();
  const accion = producto
    ? accionActualizarProducto.bind(null, producto.id)
    : accionCrearProducto;
  const [estado, ejecutarAccion, pendiente] = useActionState(
    accion,
    estadoInicial,
  );
  const [nombre, setNombre] = useState(producto?.nombre ?? "");
  const [slug, setSlug] = useState(producto?.slug ?? "");
  const [slugPersonalizado, setSlugPersonalizado] = useState(Boolean(producto));
  const [categoriaNueva, setCategoriaNueva] = useState(categorias.length === 0);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(
    producto?.categoriaId ?? "",
  );
  const [tematicaNueva, setTematicaNueva] = useState(false);
  const [tematicaSeleccionada, setTematicaSeleccionada] = useState(
    producto?.tematicaId ?? "",
  );
  const contadorTalles = useRef(0);
  const [talles, setTalles] = useState<FilaTalle[]>(
    (producto?.talles ?? []).map((talle) => ({
      ...talle,
      clave: talle.id,
    })),
  );
  const [tallesQuitadosConDatos, setTallesQuitadosConDatos] = useState<
    string[]
  >([]);
  const [informacionAdicionalAbierta, setInformacionAdicionalAbierta] =
    useState(false);
  const gestorImagenesRef = useRef<GestorImagenesProductoHandle>(null);
  const [idCreacionEstable] = useState(idCreacion);
  const guardadoProcesadoRef = useRef<string | null>(null);
  const [productoPersistidoId, setProductoPersistidoId] = useState<
    string | undefined
  >(producto?.id);
  const [procesandoImagenes, setProcesandoImagenes] = useState(false);
  const [mensajeImagenes, setMensajeImagenes] = useState<string>();
  const hayErroresInformacionAdicional = Boolean(
    estado.errores?.slug ||
    estado.errores?.descripcion ||
    estado.errores?.orden ||
    estado.errores?.destacado,
  );

  const destinoExito = producto
    ? "/admin/productos?resultado=actualizado"
    : "/admin/productos?resultado=creado";

  const resolverResultadoImagenes = useCallback(
    (resumen: ResumenCargaImagenes) => {
      if (resumen.pendientes === 0 && resumen.fallidas === 0) {
        router.push(destinoExito);
        return;
      }
      setMensajeImagenes(
        `El producto se guardó correctamente. ${resumen.guardadas} de ${resumen.total} imágenes quedaron guardadas; reintentá las fallidas antes de salir.`,
      );
    },
    [destinoExito, router],
  );

  useEffect(() => {
    if (
      !estado.exito ||
      !estado.productoId ||
      !estado.guardadoId ||
      guardadoProcesadoRef.current === estado.guardadoId
    ) {
      return;
    }
    guardadoProcesadoRef.current = estado.guardadoId;
    setProductoPersistidoId(estado.productoId);

    if (!gestorImagenesRef.current?.tienePendientes()) {
      router.push(destinoExito);
      return;
    }

    setProcesandoImagenes(true);
    void gestorImagenesRef.current
      .subirPendientes(estado.productoId)
      .then(resolverResultadoImagenes)
      .finally(() => setProcesandoImagenes(false));
  }, [destinoExito, estado, resolverResultadoImagenes, router]);

  function agregarTalle() {
    contadorTalles.current += 1;
    setTalles((actuales) => [
      ...actuales,
      {
        id: null,
        nombre: "",
        sku: null,
        precioEspecifico: null,
        tieneDatosAdicionales: false,
        clave: `nuevo-${contadorTalles.current}`,
      },
    ]);
  }

  function quitarTalle(indice: number) {
    setTalles((actuales) => {
      const talle = actuales[indice];
      if (talle?.tieneDatosAdicionales) {
        setTallesQuitadosConDatos((quitados) => [...quitados, talle.nombre]);
      }
      return actuales.filter((_, posicion) => posicion !== indice);
    });
  }

  return (
    <form
      action={ejecutarAccion}
      noValidate
      onSubmit={(evento) => {
        if (productoPersistidoId && !producto) {
          evento.preventDefault();
          return;
        }
        if (!gestorImagenesRef.current?.validar()) evento.preventDefault();
      }}
    >
      {!producto ? (
        <input type="hidden" name="idCreacion" value={idCreacionEstable} />
      ) : null}
      <ContenedorFormularioAdmin
        densidad="compacta"
        acciones={
          <>
            <Link
              href="/admin/productos"
              className={buttonStyles({ variant: "secondary" })}
            >
              Cancelar
            </Link>
            <Button
              type="submit"
              disabled={
                pendiente || procesandoImagenes || Boolean(mensajeImagenes)
              }
            >
              {pendiente
                ? "Guardando producto…"
                : procesandoImagenes
                  ? "Guardando imágenes…"
                  : mensajeImagenes
                    ? "Producto guardado"
                    : "Guardar producto"}
            </Button>
          </>
        }
      >
        {estado.mensaje && !estado.exito ? (
          <p
            role="alert"
            className="rounded-sm border border-error/40 bg-error-soft p-3 text-sm text-error-light"
          >
            {estado.mensaje}
          </p>
        ) : null}

        {mensajeImagenes ? (
          <div className="rounded-sm border border-accent/40 bg-accent-soft p-3 text-sm text-foreground">
            <p role="status">{mensajeImagenes}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/admin/productos"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                Continuar luego
              </Link>
              {productoPersistidoId ? (
                <Link
                  href={`/admin/productos/${productoPersistidoId}/imagenes`}
                  className={buttonStyles({ variant: "ghost", size: "sm" })}
                >
                  Gestión avanzada
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        <section
          aria-labelledby="titulo-informacion-principal"
          className="grid gap-4 rounded-sm border border-border bg-background-secondary p-4 sm:p-5"
        >
          <div>
            <h2
              id="titulo-informacion-principal"
              className="font-display text-xl font-bold uppercase tracking-wide"
            >
              Información principal
            </h2>
            <p className="mt-1 text-sm leading-5 text-foreground-secondary">
              Los datos necesarios para identificar y publicar el producto.
            </p>
          </div>

          <Input
            id="nombre"
            name="nombre"
            label="Nombre del producto"
            value={nombre}
            onChange={(evento) => {
              const nuevoNombre = evento.target.value;
              setNombre(nuevoNombre);
              if (!slugPersonalizado) setSlug(generarSlug(nuevoNombre));
            }}
            error={estado.errores?.nombre}
            autoComplete="off"
            maxLength={150}
            density="compact"
            required
          />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid content-start gap-3">
              <Select
                id="categoriaId"
                name={categoriaNueva ? undefined : "categoriaId"}
                label="Categoría"
                value={categoriaNueva ? "__nueva__" : categoriaSeleccionada}
                onChange={(evento) => {
                  setCategoriaNueva(evento.target.value === "__nueva__");
                  if (evento.target.value !== "__nueva__") {
                    setCategoriaSeleccionada(evento.target.value);
                  }
                }}
                error={estado.errores?.categoriaId}
                density="compact"
                required
              >
                <option value="" disabled>
                  Seleccioná una categoría
                </option>
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nombre}
                    {categoria.estaVisible ? "" : " (oculta)"}
                  </option>
                ))}
                <option value="__nueva__">+ Crear nueva categoría</option>
              </Select>
              {categoriaNueva ? (
                <Input
                  id="categoriaNueva"
                  name="categoriaNueva"
                  label="Nombre de la nueva categoría"
                  error={estado.errores?.categoriaNueva}
                  maxLength={100}
                  autoComplete="off"
                  density="compact"
                  required
                />
              ) : null}
            </div>

            <div className="grid content-start gap-3">
              <Select
                id="tematicaId"
                name={tematicaNueva ? undefined : "tematicaId"}
                label="Temática (opcional)"
                value={tematicaNueva ? "__nueva__" : tematicaSeleccionada}
                onChange={(evento) => {
                  setTematicaNueva(evento.target.value === "__nueva__");
                  if (evento.target.value !== "__nueva__") {
                    setTematicaSeleccionada(evento.target.value);
                  }
                }}
                error={estado.errores?.tematicaId}
                density="compact"
              >
                <option value="">Sin temática</option>
                {tematicas.map((tematica) => (
                  <option key={tematica.id} value={tematica.id}>
                    {tematica.nombre}
                    {tematica.estaVisible ? "" : " (oculta)"}
                  </option>
                ))}
                <option value="__nueva__">+ Crear nueva temática</option>
              </Select>
              {tematicaNueva ? (
                <Input
                  id="tematicaNueva"
                  name="tematicaNueva"
                  label="Nombre de la nueva temática"
                  error={estado.errores?.tematicaNueva}
                  maxLength={100}
                  autoComplete="off"
                  density="compact"
                />
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              id="precioBase"
              name="precioBase"
              type="text"
              inputMode="decimal"
              label="Precio"
              defaultValue={producto?.precioBase ?? ""}
              error={estado.errores?.precioBase}
              hint="Usá punto o coma para centavos. Ejemplo: 25000,50."
              placeholder="25000"
              density="compact"
              required
            />
            <Select
              id="publicacion"
              name="publicacion"
              label="Estado"
              defaultValue={
                producto
                  ? obtenerPublicacionProducto(producto.estado)
                  : "PUBLICADO"
              }
              error={estado.errores?.publicacion}
              density="compact"
              required
            >
              {ESTADOS_PUBLICACION_PRODUCTO.map((publicacion) => (
                <option key={publicacion} value={publicacion}>
                  {ETIQUETAS_PUBLICACION_PRODUCTO[publicacion]}
                </option>
              ))}
            </Select>
          </div>
        </section>

        <section
          aria-labelledby="titulo-talles-producto"
          className="rounded-sm border border-border bg-background-secondary p-4 sm:p-5"
        >
          <input
            type="hidden"
            name="talles"
            value={JSON.stringify(
              talles.map(({ id, nombre }) => ({ id, nombre })),
            )}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                id="titulo-talles-producto"
                className="font-display text-xl font-bold uppercase tracking-wide"
              >
                Talles
              </h2>
              <p className="mt-1 text-sm leading-5 text-foreground-secondary">
                Opcionales, sin cantidades ni stock.
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={agregarTalle}>
              Agregar talle
            </Button>
          </div>

          {estado.errores?.talles ? (
            <p role="alert" className="mt-3 text-sm text-error-light">
              {estado.errores.talles}
            </p>
          ) : null}

          {talles.length === 0 ? (
            <p className="mt-3 rounded-sm border border-dashed border-border px-3 py-3 text-sm text-muted">
              Sin talles. Podés guardar el producto así.
            </p>
          ) : (
            <div className="mt-3 grid gap-2">
              {talles.map((talle, indice) => (
                <div
                  key={talle.clave}
                  className="grid gap-2 rounded-sm border border-border bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
                >
                  <Input
                    id={`talle-${talle.clave}`}
                    label={`Talle ${indice + 1}`}
                    value={talle.nombre}
                    onChange={(evento) =>
                      setTalles((actuales) =>
                        actuales.map((fila, posicion) =>
                          posicion === indice
                            ? { ...fila, nombre: evento.target.value }
                            : fila,
                        ),
                      )
                    }
                    maxLength={100}
                    density="compact"
                    required
                  />
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => quitarTalle(indice)}
                    aria-label={`Quitar talle ${talle.nombre || indice + 1}`}
                  >
                    Quitar
                  </Button>
                  {talle.tieneDatosAdicionales ? (
                    <p className="text-xs leading-5 text-muted sm:col-span-2">
                      Conserva su ID
                      {talle.sku ? `, SKU ${talle.sku}` : ""}
                      {talle.precioEspecifico
                        ? " y precio específico"
                        : ""}{" "}
                      mientras permanezca en el formulario.
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {tallesQuitadosConDatos.length > 0 ? (
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-sm border border-accent/50 bg-accent/10 p-3 text-sm">
              <input
                type="checkbox"
                name="confirmarEliminacionTallesConDatos"
                className="mt-0.5 size-5 shrink-0 accent-accent"
                required
              />
              <span>
                Confirmo que se eliminarán {tallesQuitadosConDatos.join(", ")},
                incluyendo su SKU o precio específico. Esta acción también
                quitará esas selecciones de carritos cuando se vuelvan a
                validar.
              </span>
            </label>
          ) : null}
          {estado.errores?.confirmarEliminacionTallesConDatos ? (
            <p role="alert" className="mt-2 text-sm text-error-light">
              {estado.errores.confirmarEliminacionTallesConDatos}
            </p>
          ) : null}
        </section>

        <GestorImagenesProducto
          ref={gestorImagenesRef}
          nombreProducto={nombre}
          cantidadImagenesExistentes={cantidadImagenesExistentes}
          productoIdDisponible={productoPersistidoId}
          onResultado={resolverResultadoImagenes}
        />

        <details
          open={informacionAdicionalAbierta || hayErroresInformacionAdicional}
          onToggle={(evento) => {
            if (!evento.currentTarget.open && hayErroresInformacionAdicional) {
              evento.currentTarget.open = true;
              return;
            }
            setInformacionAdicionalAbierta(evento.currentTarget.open);
          }}
          className="group rounded-sm border border-border bg-background-secondary"
        >
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-4 font-display text-lg font-bold uppercase tracking-wide marker:content-none hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-5 [&::-webkit-details-marker]:hidden">
            Información adicional
            <span
              aria-hidden="true"
              className="text-xl transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <div className="grid gap-4 border-t border-border p-4 sm:p-5">
            <Textarea
              id="descripcion"
              name="descripcion"
              label="Descripción"
              defaultValue={producto?.descripcion ?? ""}
              error={estado.errores?.descripcion}
              maxLength={5000}
              density="compact"
              required
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Input
                id="slug"
                name="slug"
                label="Slug"
                value={slug}
                onChange={(evento) => {
                  setSlug(evento.target.value);
                  setSlugPersonalizado(true);
                }}
                error={estado.errores?.slug}
                hint="Identificador legible. Ejemplo: remera-metallica-negra."
                autoComplete="off"
                maxLength={160}
                density="compact"
                required
              />
              <Input
                id="orden"
                name="orden"
                type="number"
                label="Orden (opcional)"
                defaultValue={producto?.orden ?? ""}
                error={estado.errores?.orden}
                hint="Vacío deja el producto sin orden específico."
                min={0}
                max={999999}
                step={1}
                density="compact"
              />
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border border-border bg-surface px-3 py-2.5 text-sm font-semibold text-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
              <input
                type="checkbox"
                name="destacado"
                defaultChecked={producto?.destacado ?? false}
                className="size-5 accent-accent"
              />
              Producto destacado
            </label>
            {estado.errores?.destacado ? (
              <p role="alert" className="text-sm text-error-light">
                {estado.errores.destacado}
              </p>
            ) : null}
          </div>
        </details>
      </ContenedorFormularioAdmin>
    </form>
  );
}
