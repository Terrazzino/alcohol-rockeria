import { describe, expect, it } from "vitest";

import {
  clasificarReferenciaBlob,
  resolverIdentidadBlob,
} from "./identidad-blob";

const STORE = "store_Abc123";
const TOKEN = "vercel_blob_rw_Abc123_secreto";

function identidadValida() {
  const identidad = resolverIdentidadBlob({
    expectedStoreId: STORE,
    storeId: STORE,
    readWriteToken: TOKEN,
  });
  if (!identidad.valida) throw new Error("Configuración inválida en test");
  return identidad;
}

describe("identidad del almacenamiento Blob", () => {
  it("acepta OIDC/store y token cuando apuntan al store esperado", () => {
    expect(
      resolverIdentidadBlob({
        expectedStoreId: STORE,
        storeId: STORE,
        readWriteToken: TOKEN,
      }),
    ).toMatchObject({ valida: true, storeId: STORE });
  });

  it("admite configuración OIDC sin token y token sin BLOB_STORE_ID", () => {
    expect(
      resolverIdentidadBlob({ expectedStoreId: STORE, storeId: STORE }),
    ).toMatchObject({ valida: true });
    expect(
      resolverIdentidadBlob({
        expectedStoreId: STORE,
        readWriteToken: TOKEN,
      }),
    ).toMatchObject({ valida: true });
  });

  it("rechaza identidades activas contradictorias", () => {
    expect(
      resolverIdentidadBlob({
        expectedStoreId: STORE,
        storeId: STORE,
        readWriteToken: "vercel_blob_rw_Otro456_secreto",
      }),
    ).toEqual({ valida: false, codigo: "IDENTIDADES_CONTRADICTORIAS" });
  });

  it("rechaza configuración ausente y diferencias con la identidad esperada", () => {
    expect(resolverIdentidadBlob({})).toEqual({
      valida: false,
      codigo: "IDENTIDAD_ESPERADA_AUSENTE",
    });
    expect(
      resolverIdentidadBlob({
        expectedStoreId: STORE,
        storeId: "store_Otro456",
      }),
    ).toEqual({ valida: false, codigo: "IDENTIDAD_NO_ESPERADA" });
  });
});

describe("clasificación de referencias Blob", () => {
  it("reconoce una URL exacta del almacenamiento activo", () => {
    expect(
      clasificarReferenciaBlob(
        "https://abc123.public.blob.vercel-storage.com/productos/imagen.webp",
        identidadValida(),
      ),
    ).toMatchObject({ tipo: "propia" });
  });

  it("distingue una URL válida de otro almacenamiento", () => {
    expect(
      clasificarReferenciaBlob(
        "https://otro456.public.blob.vercel-storage.com/productos/imagen.webp",
        identidadValida(),
      ),
    ).toMatchObject({ tipo: "externa" });
  });

  it.each([
    "no-es-una-url",
    "http://abc123.public.blob.vercel-storage.com/productos/imagen.webp",
    "https://abc123.public.blob.vercel-storage.com.evil.test/productos/imagen.webp",
    "https://evil-abc123.public.blob.vercel-storage.com.evil.test/imagen.webp",
    "https://abc123.public.blob.vercel-storage.com/",
  ])("rechaza una referencia inválida o manipulada: %s", (referencia) => {
    expect(
      clasificarReferenciaBlob(referencia, identidadValida()),
    ).toMatchObject({ tipo: "invalida" });
  });
});
