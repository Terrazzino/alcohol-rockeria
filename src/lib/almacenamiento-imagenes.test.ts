import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { eliminarBlob, leerBlob, listarBlobs, subirBlob } = vi.hoisted(() => ({
  eliminarBlob: vi.fn(),
  leerBlob: vi.fn(),
  listarBlobs: vi.fn(),
  subirBlob: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock(
  "@/domain/identidad-blob",
  async () => import("../domain/identidad-blob"),
);
vi.mock("@vercel/blob", () => ({
  del: eliminarBlob,
  head: leerBlob,
  list: listarBlobs,
  put: subirBlob,
}));

import {
  buscarBlobsCargaImagen,
  eliminarImagenAlmacenada,
  eliminarImagenesAlmacenadas,
  eliminarImagenPropiaAlmacenada,
  subirImagenProductoIdempotente,
} from "./almacenamiento-imagenes";

const STORE_ID = "store_Abc123";
const STORE_PRODUCCION = "store_Prod789";
const TOKEN = "vercel_blob_rw_Abc123_secreto";
const URL_PROPIA =
  "https://abc123.public.blob.vercel-storage.com/productos/imagen.webp";
const URL_EXTERNA =
  "https://otro456.public.blob.vercel-storage.com/productos/imagen.webp";
const URL_PRODUCCION =
  "https://prod789.public.blob.vercel-storage.com/productos/imagen.webp";

function configurarEntornoValido() {
  vi.stubEnv("BLOB_EXPECTED_STORE_ID", STORE_ID);
  vi.stubEnv("BLOB_PRODUCTION_STORE_ID", STORE_PRODUCCION);
  vi.stubEnv("BLOB_STORE_ID", STORE_ID);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", TOKEN);
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("VERCEL_ENV", "");
}

function configurarEntornoPreview() {
  vi.stubEnv("BLOB_EXPECTED_STORE_ID", STORE_ID);
  vi.stubEnv("BLOB_PRODUCTION_STORE_ID", STORE_PRODUCCION);
  vi.stubEnv("BLOB_STORE_ID", STORE_ID);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("VERCEL_ENV", "preview");
}

function configurarEntornoProduccion() {
  vi.stubEnv("BLOB_EXPECTED_STORE_ID", STORE_PRODUCCION);
  vi.stubEnv("BLOB_PRODUCTION_STORE_ID", STORE_PRODUCCION);
  vi.stubEnv("BLOB_STORE_ID", STORE_PRODUCCION);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("VERCEL_ENV", "production");
}

describe("borrado aislado en Vercel Blob", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    configurarEntornoValido();
    eliminarBlob.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("elimina físicamente una URL exacta del almacenamiento activo", async () => {
    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "eliminada",
    });
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PROPIA, { token: TOKEN });
  });

  it("desvincula una referencia externa sin enviarla a del", async () => {
    await expect(eliminarImagenAlmacenada(URL_EXTERNA)).resolves.toEqual({
      estado: "referencia_externa",
    });
    expect(eliminarBlob).not.toHaveBeenCalled();
  });

  it.each([
    "no-es-url",
    "http://abc123.public.blob.vercel-storage.com/productos/imagen.webp",
    "https://abc123.public.blob.vercel-storage.com.evil.test/productos/imagen.webp",
  ])("rechaza una URL inválida sin llamar a del: %s", async (referencia) => {
    await expect(eliminarImagenAlmacenada(referencia)).resolves.toEqual({
      estado: "url_invalida",
    });
    expect(eliminarBlob).not.toHaveBeenCalled();
  });

  it("bloquea el borrado con identidades contradictorias", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_Otro456_secreto");
    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "configuracion_invalida",
      codigo: "IDENTIDADES_CONTRADICTORIAS",
    });
    expect(eliminarBlob).not.toHaveBeenCalled();
  });

  it("bloquea el borrado cuando falta la identidad esperada", async () => {
    vi.stubEnv("BLOB_EXPECTED_STORE_ID", "");
    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "configuracion_invalida",
      codigo: "IDENTIDAD_ESPERADA_AUSENTE",
    });
    expect(eliminarBlob).not.toHaveBeenCalled();
  });

  it("procesa un producto mixto borrando sólo archivos propios", async () => {
    await expect(
      eliminarImagenesAlmacenadas([URL_PROPIA, URL_EXTERNA]),
    ).resolves.toEqual({
      eliminadas: 1,
      referenciasExternas: 1,
      urlsInvalidas: 0,
      configuracionesInvalidas: 0,
      fallidas: 0,
    });
    expect(eliminarBlob).toHaveBeenCalledTimes(1);
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PROPIA, { token: TOKEN });
  });

  it("permite compensar un archivo propio y bloquea uno externo", async () => {
    await expect(
      eliminarImagenPropiaAlmacenada(URL_PROPIA),
    ).resolves.toBeUndefined();
    eliminarBlob.mockClear();

    await expect(eliminarImagenPropiaAlmacenada(URL_EXTERNA)).rejects.toThrow(
      "no pertenece",
    );
    expect(eliminarBlob).not.toHaveBeenCalled();
  });

  it("pasa el token explícito al SDK en una carga local", async () => {
    subirBlob.mockResolvedValue({
      pathname: "productos/producto/carga-huella.webp",
      url: URL_PROPIA,
      contentType: "image/webp",
    });
    const archivo = new File(["imagen"], "imagen.webp", {
      type: "image/webp",
    });

    await subirImagenProductoIdempotente(
      "productos/producto/carga-huella.webp",
      archivo,
    );

    expect(subirBlob).toHaveBeenCalledWith(
      "productos/producto/carga-huella.webp",
      archivo,
      expect.objectContaining({ token: TOKEN }),
    );
    expect(subirBlob.mock.calls[0]?.[2]).not.toHaveProperty("storeId");
  });

  it("autentica listado y metadata con la misma identidad local", async () => {
    listarBlobs.mockResolvedValue({
      blobs: [
        {
          url: URL_PROPIA,
          pathname: "productos/producto/carga-huella.webp",
        },
      ],
    });
    leerBlob.mockResolvedValue({
      url: URL_PROPIA,
      pathname: "productos/producto/carga-huella.webp",
      contentType: "image/webp",
      size: 6,
    });

    await buscarBlobsCargaImagen("producto", "carga");

    expect(listarBlobs).toHaveBeenCalledWith(
      expect.objectContaining({ token: TOKEN }),
    );
    expect(leerBlob).toHaveBeenCalledWith(URL_PROPIA, { token: TOKEN });
  });

  it("usa OIDC/storeId en Preview sin pasar un token estático", async () => {
    configurarEntornoPreview();

    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "eliminada",
    });
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PROPIA, {
      storeId: STORE_ID,
    });
  });

  it("permite que el SDK resuelva OIDC desde la variable de entorno", async () => {
    configurarEntornoPreview();
    vi.stubEnv("VERCEL_OIDC_TOKEN", "oidc-ficticio-del-sdk");

    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "eliminada",
    });
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PROPIA, {
      storeId: STORE_ID,
    });
  });

  it("no hace fallback cuando falla una operación autenticada con OIDC", async () => {
    configurarEntornoPreview();
    eliminarBlob.mockRejectedValue(new Error("403 con detalle sensible"));

    await expect(eliminarImagenAlmacenada(URL_PROPIA)).rejects.toMatchObject({
      name: "ErrorOperacionAlmacenamientoBlob",
      codigo: "ELIMINAR",
      message: "La operación con el almacenamiento Blob no pudo completarse.",
    });
    expect(eliminarBlob).toHaveBeenCalledTimes(1);
    expect(eliminarBlob.mock.calls[0]?.[1]).toEqual({ storeId: STORE_ID });
  });

  it("selecciona el store productivo mediante OIDC sin credenciales reales", async () => {
    configurarEntornoProduccion();

    await expect(eliminarImagenAlmacenada(URL_PRODUCCION)).resolves.toEqual({
      estado: "eliminada",
    });
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PRODUCCION, {
      storeId: STORE_PRODUCCION,
    });
  });

  it("bloquea un token estático en Preview antes de invocar el SDK", async () => {
    configurarEntornoPreview();
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", TOKEN);

    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "configuracion_invalida",
      codigo: "TOKEN_ESTATICO_NO_PERMITIDO",
    });
    expect(eliminarBlob).not.toHaveBeenCalled();
  });

  it("bloquea una identidad incorrecta antes de invocar el SDK", async () => {
    configurarEntornoPreview();
    vi.stubEnv("BLOB_STORE_ID", "store_Otro456");

    await expect(eliminarImagenAlmacenada(URL_PROPIA)).resolves.toEqual({
      estado: "configuracion_invalida",
      codigo: "IDENTIDAD_NO_ESPERADA",
    });
    expect(eliminarBlob).not.toHaveBeenCalled();
  });
});
