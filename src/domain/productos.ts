import { z } from "zod";

import { PATRON_SLUG, generarSlug } from "./slug";

export const ESTADOS_PRODUCTO_PERSISTIDOS = [
  "ACTIVO",
  "SIN_STOCK",
  "OCULTO",
] as const;
export type EstadoProductoDominio =
  (typeof ESTADOS_PRODUCTO_PERSISTIDOS)[number];

export const ESTADOS_PUBLICACION_PRODUCTO = ["PUBLICADO", "OCULTO"] as const;
export type EstadoPublicacionProducto =
  (typeof ESTADOS_PUBLICACION_PRODUCTO)[number];

export const ETIQUETAS_PUBLICACION_PRODUCTO: Record<
  EstadoPublicacionProducto,
  string
> = {
  PUBLICADO: "Publicado",
  OCULTO: "Oculto",
};

export function obtenerPublicacionProducto(
  estado: EstadoProductoDominio,
): EstadoPublicacionProducto {
  return estado === "OCULTO" ? "OCULTO" : "PUBLICADO";
}

export function resolverEstadoPersistido(
  publicacion: EstadoPublicacionProducto,
  estadoActual?: EstadoProductoDominio,
): EstadoProductoDominio {
  if (publicacion === "OCULTO") return "OCULTO";
  return estadoActual === "SIN_STOCK" ? "SIN_STOCK" : "ACTIVO";
}

export const PRECIO_MAXIMO_CENTAVOS = 999_999_999_999;

export function normalizarPrecio(valor: string) {
  return valor.trim().replace(",", ".");
}

export function precioACentavos(valor: string): number | null {
  const normalizado = normalizarPrecio(valor);

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalizado)) return null;

  const [enteros, decimales = ""] = normalizado.split(".");
  return Number(enteros) * 100 + Number(decimales.padEnd(2, "0"));
}

export function formatearPrecioArgentino(valor: string) {
  const centavos = precioACentavos(valor);
  if (centavos === null) return "Precio inválido";

  const enteros = Math.trunc(centavos / 100);
  const decimales = centavos % 100;
  const parteEntera = new Intl.NumberFormat("es-AR").format(enteros);

  return decimales === 0
    ? `$ ${parteEntera}`
    : `$ ${parteEntera},${decimales.toString().padStart(2, "0")}`;
}

export function crearEsquemaPrecio(mensajeRequerido = "Ingresá un precio.") {
  return z
    .string({ error: mensajeRequerido })
    .transform(normalizarPrecio)
    .superRefine((valor, contexto) => {
      const centavos = precioACentavos(valor);

      if (centavos === null) {
        contexto.addIssue({
          code: "custom",
          message: "Ingresá un precio válido con hasta 2 decimales.",
        });
        return;
      }

      if (centavos > PRECIO_MAXIMO_CENTAVOS) {
        contexto.addIssue({
          code: "custom",
          message: "El precio no puede superar $ 9.999.999.999,99.",
        });
      }
    });
}

const esquemaOrdenOpcional = z.preprocess(
  (valor) => (typeof valor === "string" && valor.trim() === "" ? null : valor),
  z.coerce
    .number({ error: "Ingresá un número de orden válido." })
    .int("El orden debe ser un número entero.")
    .min(0, "El orden no puede ser negativo.")
    .max(999999, "El orden es demasiado alto.")
    .nullable(),
);

const esquemaIdOpcional = (mensaje: string) =>
  z.preprocess(
    (valor) =>
      typeof valor === "string" && valor.trim() === "" ? null : valor,
    z.uuid(mensaje).nullable(),
  );

const esquemaNombreClasificacionOpcional = z.preprocess(
  (valor) => (typeof valor === "string" && valor.trim() === "" ? null : valor),
  z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(100, "El nombre no puede superar 100 caracteres.")
    .nullable()
    .refine(
      (nombre) => nombre === null || generarSlug(nombre).length > 0,
      "El nombre debe incluir letras o números.",
    ),
);

export const esquemaTalleProducto = z.object({
  id: z.uuid("El identificador del talle no es válido.").nullable(),
  nombre: z
    .string({ error: "Ingresá el talle." })
    .trim()
    .min(1, "Ingresá el talle.")
    .max(100, "El talle no puede superar 100 caracteres."),
});

const esquemaTallesFormulario = z
  .string({ error: "Los talles no son válidos." })
  .transform((valor, contexto): unknown => {
    try {
      return JSON.parse(valor);
    } catch {
      contexto.addIssue({
        code: "custom",
        message: "Los talles no son válidos.",
      });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(esquemaTalleProducto)
      .max(100, "No podés cargar más de 100 talles."),
  )
  .superRefine((talles, contexto) => {
    const ids = new Set<string>();
    const nombres = new Set<string>();

    talles.forEach((talle, indice) => {
      if (talle.id) {
        if (ids.has(talle.id)) {
          contexto.addIssue({
            code: "custom",
            message: "Hay un talle existente repetido.",
            path: [indice, "id"],
          });
        }
        ids.add(talle.id);
      }

      const claveNombre = generarSlug(talle.nombre);
      if (nombres.has(claveNombre)) {
        contexto.addIssue({
          code: "custom",
          message: "No repitas el mismo talle.",
          path: [indice, "nombre"],
        });
      }
      nombres.add(claveNombre);
    });
  });

export const esquemaProducto = z
  .object({
    nombre: z
      .string({ error: "Ingresá el nombre." })
      .trim()
      .min(2, "El nombre debe tener al menos 2 caracteres.")
      .max(150, "El nombre no puede superar 150 caracteres."),
    slug: z
      .string({ error: "Ingresá el slug." })
      .trim()
      .min(1, "Ingresá el slug.")
      .max(160, "El slug no puede superar 160 caracteres.")
      .regex(
        PATRON_SLUG,
        "Usá solamente letras minúsculas, números y guiones simples.",
      ),
    descripcion: z
      .string({ error: "Ingresá la descripción." })
      .trim()
      .min(1, "Ingresá la descripción.")
      .max(5000, "La descripción no puede superar 5000 caracteres."),
    precioBase: crearEsquemaPrecio("Ingresá el precio base."),
    categoriaId: esquemaIdOpcional("Seleccioná una categoría válida."),
    categoriaNueva: esquemaNombreClasificacionOpcional,
    tematicaId: esquemaIdOpcional("Seleccioná una temática válida."),
    tematicaNueva: esquemaNombreClasificacionOpcional,
    publicacion: z.enum(ESTADOS_PUBLICACION_PRODUCTO, {
      error: "Seleccioná un estado válido.",
    }),
    destacado: z.boolean({ error: "El estado destacado no es válido." }),
    orden: esquemaOrdenOpcional,
    talles: esquemaTallesFormulario,
    confirmarEliminacionTallesConDatos: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    if (Boolean(datos.categoriaId) === Boolean(datos.categoriaNueva)) {
      contexto.addIssue({
        code: "custom",
        message: "Seleccioná una categoría existente o escribí una nueva.",
        path: ["categoriaId"],
      });
    }

    if (datos.tematicaId && datos.tematicaNueva) {
      contexto.addIssue({
        code: "custom",
        message: "Seleccioná una temática existente o escribí una nueva.",
        path: ["tematicaId"],
      });
    }
  });

export type DatosProducto = z.infer<typeof esquemaProducto>;
export type TalleProductoEntrada = z.infer<typeof esquemaTalleProducto>;
export type CampoProducto = keyof DatosProducto;
export type ErroresProducto = Partial<Record<CampoProducto, string>>;

export interface OpcionRelacionProducto {
  id: string;
  nombre: string;
  estaVisible: boolean;
}

export interface TalleProductoEditable {
  id: string;
  nombre: string;
  sku: string | null;
  precioEspecifico: string | null;
  tieneDatosAdicionales: boolean;
}

export interface ProductoListado {
  id: string;
  nombre: string;
  slug: string;
  precioBase: string;
  estado: EstadoProductoDominio;
  destacado: boolean;
  orden: number | null;
  categoria: Omit<OpcionRelacionProducto, "estaVisible">;
  tematica: Omit<OpcionRelacionProducto, "estaVisible"> | null;
  imagenPrincipal: {
    rutaImagen: string;
    textoAlternativo: string;
  } | null;
  cantidadVariantes: number;
  cantidadImagenes: number;
}

export interface ProductoEditable {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  precioBase: string;
  categoriaId: string;
  tematicaId: string | null;
  estado: EstadoProductoDominio;
  destacado: boolean;
  orden: number | null;
  talles: TalleProductoEditable[];
}

export function resolverCreacionIdempotente(
  existente: { slug: string } | null,
  slugSolicitado: string,
) {
  if (!existente) return "CREAR" as const;
  return existente.slug === slugSolicitado
    ? ("REUTILIZAR" as const)
    : ("CONFLICTO" as const);
}

export function validarProducto(entrada: unknown) {
  return esquemaProducto.safeParse(entrada);
}

export function mapearErroresProducto(error: z.ZodError): ErroresProducto {
  return error.issues.reduce<ErroresProducto>((errores, issue) => {
    const campo = issue.path[0];

    if (
      (campo === "nombre" ||
        campo === "slug" ||
        campo === "descripcion" ||
        campo === "precioBase" ||
        campo === "categoriaId" ||
        campo === "categoriaNueva" ||
        campo === "tematicaId" ||
        campo === "tematicaNueva" ||
        campo === "publicacion" ||
        campo === "destacado" ||
        campo === "orden" ||
        campo === "talles" ||
        campo === "confirmarEliminacionTallesConDatos") &&
      !errores[campo]
    ) {
      errores[campo] = issue.message;
    }

    return errores;
  }, {});
}
