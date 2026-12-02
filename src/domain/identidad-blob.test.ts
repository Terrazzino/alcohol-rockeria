import { describe, expect, it } from "vitest";

import {
  clasificarReferenciaBlob,
  resolverIdentidadBlob,
} from "./identidad-blob";

const STORE = "store_Abc123";
const STORE_PRODUCCION = "store_Prod789";
const TOKEN = "vercel_blob_rw_Abc123_secreto";

function configuracionLocal(
  cambios: Partial<Parameters<typeof resolverIdentidadBlob>[0]> = {},
) {
  return {
    expectedStoreId: STORE,
    productionStoreId: STORE_PRODUCCION,
    storeId: STORE,
    readWriteToken: TOKEN,
    ...cambios,
  };
}

function identidadValida() {
  const identidad = resolverIdentidadBlob(configuracionLocal());
  if (!identidad.valida) throw new Error("Configuración inválida en test");
  return identidad;
}

describe("identidad del almacenamiento Blob", () => {
  it("usa token estático explícito en Local y Development", () => {
    expect(resolverIdentidadBlob(configuracionLocal())).toMatchObject({
      valida: true,
      storeId: STORE,
      modo: "token_estatico",
      contexto: "local",
      token: TOKEN,
    });
    expect(
      resolverIdentidadBlob({
        ...configuracionLocal(),
        vercel: "1",
        vercelEnv: "development",
      }),
    ).toMatchObject({
      valida: true,
      modo: "token_estatico",
      contexto: "development",
    });
  });

  it.each(["preview", "production"] as const)(
    "usa exclusivamente OIDC en Vercel %s",
    (vercelEnv) => {
      const store = vercelEnv === "production" ? STORE_PRODUCCION : STORE;
      expect(
        resolverIdentidadBlob({
          expectedStoreId: store,
          productionStoreId: STORE_PRODUCCION,
          storeId: store,
          vercel: "1",
          vercelEnv,
        }),
      ).toMatchObject({ valida: true, modo: "oidc", contexto: vercelEnv });
    },
  );

  it.each(["local", "development", "preview"] as const)(
    "bloquea el store productivo en %s",
    (contexto) => {
      const entorno =
        contexto === "local" ? {} : { vercel: "1", vercelEnv: contexto };
      expect(
        resolverIdentidadBlob({
          expectedStoreId: STORE_PRODUCCION,
          productionStoreId: STORE_PRODUCCION,
          storeId: STORE_PRODUCCION,
          readWriteToken:
            contexto === "preview"
              ? undefined
              : "vercel_blob_rw_Prod789_secreto",
          ...entorno,
        }),
      ).toEqual({ valida: false, codigo: "PRODUCCION_BLOQUEADA" });
    },
  );

  it("bloquea el store de desarrollo en Production", () => {
    expect(
      resolverIdentidadBlob({
        expectedStoreId: STORE,
        productionStoreId: STORE_PRODUCCION,
        storeId: STORE,
        vercel: "1",
        vercelEnv: "production",
      }),
    ).toEqual({ valida: false, codigo: "STORE_PRODUCCION_REQUERIDO" });
  });

  it("rechaza configuraciones ausentes o contradictorias", () => {
    expect(resolverIdentidadBlob({})).toEqual({
      valida: false,
      codigo: "IDENTIDAD_ESPERADA_AUSENTE",
    });
    expect(
      resolverIdentidadBlob(configuracionLocal({ productionStoreId: "" })),
    ).toEqual({ valida: false, codigo: "IDENTIDAD_PRODUCCION_AUSENTE" });
    expect(
      resolverIdentidadBlob(configuracionLocal({ storeId: "store_Otro456" })),
    ).toEqual({ valida: false, codigo: "IDENTIDAD_NO_ESPERADA" });
    expect(
      resolverIdentidadBlob(configuracionLocal({ storeId: "Abc123" })),
    ).toEqual({ valida: false, codigo: "IDENTIDAD_NO_ESPERADA" });
    expect(
      resolverIdentidadBlob({
        ...configuracionLocal(),
        readWriteToken: "vercel_blob_rw_Otro456_secreto",
      }),
    ).toEqual({ valida: false, codigo: "IDENTIDADES_CONTRADICTORIAS" });
  });

  it("delega OIDC al SDK y exige el token sólo en contextos locales", () => {
    expect(
      resolverIdentidadBlob(configuracionLocal({ readWriteToken: undefined })),
    ).toEqual({ valida: false, codigo: "TOKEN_ESTATICO_AUSENTE" });
    expect(
      resolverIdentidadBlob({
        expectedStoreId: STORE,
        productionStoreId: STORE_PRODUCCION,
        storeId: STORE,
        vercel: "1",
        vercelEnv: "preview",
      }),
    ).toMatchObject({ valida: true, modo: "oidc", contexto: "preview" });
    expect(
      resolverIdentidadBlob({
        ...configuracionLocal(),
        vercel: "1",
        vercelEnv: "preview",
      }),
    ).toEqual({ valida: false, codigo: "TOKEN_ESTATICO_NO_PERMITIDO" });
  });

  it("rechaza contextos ambiguos", () => {
    expect(
      resolverIdentidadBlob(configuracionLocal({ vercelEnv: "preview" })),
    ).toEqual({ valida: false, codigo: "CONTEXTO_INVALIDO" });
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

  it("distingue explícitamente una URL del almacenamiento productivo", () => {
    expect(
      clasificarReferenciaBlob(
        "https://prod789.public.blob.vercel-storage.com/productos/imagen.webp",
        identidadValida(),
      ),
    ).toMatchObject({ tipo: "productiva" });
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
