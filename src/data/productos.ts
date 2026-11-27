import "server-only";

import { Prisma } from "@/generated/prisma/client";

import type {
  DatosProducto,
  EstadoProductoDominio,
  OpcionRelacionProducto,
  ProductoEditable,
  ProductoListado,
} from "@/domain/productos";
import {
  resolverCreacionIdempotente,
  resolverEstadoPersistido,
} from "@/domain/productos";
import { generarSlug } from "@/domain/slug";
import { clientePrisma } from "@/lib/prisma";

import { ordenImagenesProductoPublicas } from "./orden-imagenes-publicas";

const seleccionProductoEditable = {
  id: true,
  nombre: true,
  slug: true,
  descripcion: true,
  precioBase: true,
  categoriaId: true,
  bandaId: true,
  estado: true,
  destacado: true,
  orden: true,
  variantes: {
    select: {
      id: true,
      nombre: true,
      sku: true,
      precioEspecifico: true,
      orden: true,
    },
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
  },
} satisfies Prisma.ProductoSelect;

function prepararDatosPersistencia(datos: DatosProducto) {
  return {
    nombre: datos.nombre,
    slug: datos.slug,
    descripcion: datos.descripcion,
    precioBase: new Prisma.Decimal(datos.precioBase),
    destacado: datos.destacado,
    orden: datos.orden,
  };
}

export class ErrorGuardadoProducto extends Error {
  constructor(
    public readonly codigo:
      | "REFERENCIA_INVALIDA"
      | "TALLE_AJENO"
      | "CONFIRMACION_REQUERIDA"
      | "PRODUCTO_INEXISTENTE"
      | "CREACION_REPETIDA_CONFLICTIVA",
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorGuardadoProducto";
  }
}

function elegirSlugUnico(nombre: string, slugs: Set<string>) {
  const base = generarSlug(nombre);
  let candidato = base;
  let sufijo = 2;

  while (slugs.has(candidato)) {
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
  }

  return candidato;
}

async function resolverCategoria(
  transaccion: Prisma.TransactionClient,
  id: string | null,
  nombreNuevo: string | null,
) {
  if (id) {
    const categoria = await transaccion.categoria.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!categoria) {
      throw new ErrorGuardadoProducto(
        "REFERENCIA_INVALIDA",
        "La categoría seleccionada ya no existe.",
      );
    }
    return categoria.id;
  }

  if (!nombreNuevo) {
    throw new ErrorGuardadoProducto(
      "REFERENCIA_INVALIDA",
      "La categoría es obligatoria.",
    );
  }

  const categorias = await transaccion.categoria.findMany({
    select: { id: true, nombre: true, slug: true },
    orderBy: [{ creadoEn: "asc" }, { id: "asc" }],
  });
  const clave = generarSlug(nombreNuevo);
  const equivalente = categorias.find(
    (categoria) => generarSlug(categoria.nombre) === clave,
  );
  if (equivalente) return equivalente.id;

  const categoria = await transaccion.categoria.create({
    data: {
      nombre: nombreNuevo,
      slug: elegirSlugUnico(
        nombreNuevo,
        new Set(categorias.map(({ slug }) => slug)),
      ),
    },
    select: { id: true },
  });
  return categoria.id;
}

async function resolverTematica(
  transaccion: Prisma.TransactionClient,
  id: string | null,
  nombreNuevo: string | null,
) {
  if (id) {
    const tematica = await transaccion.banda.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!tematica) {
      throw new ErrorGuardadoProducto(
        "REFERENCIA_INVALIDA",
        "La temática seleccionada ya no existe.",
      );
    }
    return tematica.id;
  }

  if (!nombreNuevo) return null;

  const tematicas = await transaccion.banda.findMany({
    select: { id: true, nombre: true, slug: true },
    orderBy: [{ creadoEn: "asc" }, { id: "asc" }],
  });
  const clave = generarSlug(nombreNuevo);
  const equivalente = tematicas.find(
    (tematica) => generarSlug(tematica.nombre) === clave,
  );
  if (equivalente) return equivalente.id;

  const tematica = await transaccion.banda.create({
    data: {
      nombre: nombreNuevo,
      slug: elegirSlugUnico(
        nombreNuevo,
        new Set(tematicas.map(({ slug }) => slug)),
      ),
    },
    select: { id: true },
  });
  return tematica.id;
}

async function ejecutarTransaccionGuardado<T>(
  operacion: (transaccion: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const intentos = 3;

  for (let intento = 1; intento <= intentos; intento += 1) {
    try {
      return await clientePrisma.$transaction(operacion, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" || error.code === "P2002") &&
        intento < intentos
      ) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("No se pudo completar la transacción del producto.");
}

export async function obtenerProductos(): Promise<ProductoListado[]> {
  const productos = await clientePrisma.producto.findMany({
    select: {
      id: true,
      nombre: true,
      slug: true,
      precioBase: true,
      estado: true,
      destacado: true,
      orden: true,
      categoria: { select: { id: true, nombre: true } },
      banda: { select: { id: true, nombre: true } },
      imagenes: {
        select: { rutaImagen: true, textoAlternativo: true },
        orderBy: ordenImagenesProductoPublicas,
        take: 1,
      },
      _count: { select: { variantes: true, imagenes: true } },
    },
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
  });

  return productos.map(({ _count, banda, imagenes, ...producto }) => ({
    ...producto,
    tematica: banda,
    imagenPrincipal: imagenes[0] ?? null,
    precioBase: producto.precioBase.toString(),
    cantidadVariantes: _count.variantes,
    cantidadImagenes: _count.imagenes,
  }));
}

export async function obtenerProductoPorId(
  id: string,
): Promise<ProductoEditable | null> {
  const producto = await clientePrisma.producto.findUnique({
    where: { id },
    select: seleccionProductoEditable,
  });

  if (!producto) return null;

  const { bandaId, variantes, ...datos } = producto;
  return {
    ...datos,
    tematicaId: bandaId,
    precioBase: producto.precioBase.toString(),
    talles: variantes.map((variante) => ({
      id: variante.id,
      nombre: variante.nombre,
      sku: variante.sku,
      precioEspecifico: variante.precioEspecifico?.toString() ?? null,
      tieneDatosAdicionales:
        variante.sku !== null || variante.precioEspecifico !== null,
    })),
  };
}

export function crearProducto(id: string, datos: DatosProducto) {
  return ejecutarTransaccionGuardado(async (transaccion) => {
    const existente = await transaccion.producto.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });
    const resolucionCreacion = resolverCreacionIdempotente(
      existente,
      datos.slug,
    );
    if (resolucionCreacion === "REUTILIZAR" && existente) return existente;
    if (resolucionCreacion === "CONFLICTO") {
      throw new ErrorGuardadoProducto(
        "CREACION_REPETIDA_CONFLICTIVA",
        "Este intento de creación ya corresponde a otro producto guardado.",
      );
    }

    const categoriaId = await resolverCategoria(
      transaccion,
      datos.categoriaId,
      datos.categoriaNueva,
    );
    const bandaId = await resolverTematica(
      transaccion,
      datos.tematicaId,
      datos.tematicaNueva,
    );

    return transaccion.producto.create({
      data: {
        id,
        ...prepararDatosPersistencia(datos),
        categoriaId,
        bandaId,
        estado: resolverEstadoPersistido(datos.publicacion),
        variantes: {
          create: datos.talles.map((talle, orden) => ({
            nombre: talle.nombre,
            orden,
          })),
        },
      },
    });
  });
}

export function actualizarProducto(id: string, datos: DatosProducto) {
  return ejecutarTransaccionGuardado(async (transaccion) => {
    const actual = await transaccion.producto.findUnique({
      where: { id },
      select: {
        estado: true,
        variantes: {
          select: { id: true, sku: true, precioEspecifico: true },
        },
      },
    });
    if (!actual) {
      throw new ErrorGuardadoProducto(
        "PRODUCTO_INEXISTENTE",
        "El producto ya no existe.",
      );
    }

    const categoriaId = await resolverCategoria(
      transaccion,
      datos.categoriaId,
      datos.categoriaNueva,
    );
    const bandaId = await resolverTematica(
      transaccion,
      datos.tematicaId,
      datos.tematicaNueva,
    );
    const idsRecibidos = new Set(
      datos.talles.flatMap((talle) => (talle.id ? [talle.id] : [])),
    );
    const idsActuales = new Set(actual.variantes.map(({ id }) => id));

    if ([...idsRecibidos].some((varianteId) => !idsActuales.has(varianteId))) {
      throw new ErrorGuardadoProducto(
        "TALLE_AJENO",
        "Uno de los talles ya no existe o no pertenece al producto.",
      );
    }

    const eliminadas = actual.variantes.filter(
      (variante) => !idsRecibidos.has(variante.id),
    );
    const eliminaDatosAdicionales = eliminadas.some(
      (variante) => variante.sku !== null || variante.precioEspecifico !== null,
    );
    if (eliminaDatosAdicionales && !datos.confirmarEliminacionTallesConDatos) {
      throw new ErrorGuardadoProducto(
        "CONFIRMACION_REQUERIDA",
        "Confirmá la eliminación de talles con SKU o precio específico.",
      );
    }

    await Promise.all(
      datos.talles.map((talle, orden) =>
        talle.id
          ? transaccion.varianteProducto.update({
              where: { id: talle.id, productoId: id },
              data: { nombre: talle.nombre, orden },
            })
          : transaccion.varianteProducto.create({
              data: { productoId: id, nombre: talle.nombre, orden },
            }),
      ),
    );

    if (eliminadas.length > 0) {
      await transaccion.varianteProducto.deleteMany({
        where: { productoId: id, id: { in: eliminadas.map(({ id }) => id) } },
      });
    }

    return transaccion.producto.update({
      where: { id },
      data: {
        ...prepararDatosPersistencia(datos),
        categoriaId,
        bandaId,
        estado: resolverEstadoPersistido(datos.publicacion, actual.estado),
      },
    });
  });
}

export async function eliminarProducto(id: string) {
  return clientePrisma.$transaction(async (transaccion) => {
    const producto = await transaccion.producto.findUnique({
      where: { id },
      select: { imagenes: { select: { rutaImagen: true } } },
    });

    if (!producto) return null;

    await transaccion.producto.delete({ where: { id } });
    return producto.imagenes.map((imagen) => imagen.rutaImagen);
  });
}

export function cambiarEstadoProducto(
  id: string,
  estado: EstadoProductoDominio,
) {
  return clientePrisma.producto.update({
    where: { id },
    data: { estado },
  });
}

export function cambiarDestacadoProducto(id: string, destacado: boolean) {
  return clientePrisma.producto.update({
    where: { id },
    data: { destacado },
  });
}

export async function obtenerOpcionesRelacionesProducto(): Promise<{
  categorias: OpcionRelacionProducto[];
  tematicas: OpcionRelacionProducto[];
}> {
  const [categorias, tematicas] = await Promise.all([
    clientePrisma.categoria.findMany({
      select: { id: true, nombre: true, estaVisible: true },
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    }),
    clientePrisma.banda.findMany({
      select: { id: true, nombre: true, estaVisible: true },
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    }),
  ]);

  return { categorias, tematicas };
}
