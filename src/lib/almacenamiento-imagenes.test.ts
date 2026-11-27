import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { eliminarBlob } = vi.hoisted(() => ({
  eliminarBlob: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock(
  "@/domain/identidad-blob",
  async () => import("../domain/identidad-blob"),
);
vi.mock("@vercel/blob", () => ({
  del: eliminarBlob,
  head: vi.fn(),
  list: vi.fn(),
  put: vi.fn(),
}));

import {
  eliminarImagenAlmacenada,
  eliminarImagenesAlmacenadas,
  eliminarImagenPropiaAlmacenada,
} from "./almacenamiento-imagenes";

const STORE_ID = "store_Abc123";
const URL_PROPIA =
  "https://abc123.public.blob.vercel-storage.com/productos/imagen.webp";
const URL_EXTERNA =
  "https://otro456.public.blob.vercel-storage.com/productos/imagen.webp";

function configurarEntornoValido() {
  vi.stubEnv("BLOB_EXPECTED_STORE_ID", STORE_ID);
  vi.stubEnv("BLOB_STORE_ID", STORE_ID);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_Abc123_secreto");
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
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PROPIA);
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
    expect(eliminarBlob).toHaveBeenCalledWith(URL_PROPIA);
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
});
