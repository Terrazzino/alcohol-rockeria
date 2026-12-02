import { afterEach, describe, expect, it, vi } from "vitest";

import { descargarImagenPublicaConLimites } from "./descarga-imagen-remota";

const URL = "https://prod.public.blob.vercel-storage.com/imagen.jpg";

function respuesta(bytes: Uint8Array, url = URL, contentType = "image/jpeg") {
  const cuerpo = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const response = new Response(cuerpo, {
    status: 200,
    headers: { "content-type": contentType },
  });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

describe("descarga limitada de imágenes heredadas", () => {
  afterEach(() => vi.useRealTimers());

  it("exige origen autorizado y desactiva redirects", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(respuesta(new Uint8Array([0xff, 0xd8, 0xff, 0xd9])));
    await descargarImagenPublicaConLimites({
      url: URL,
      clasificar: () => "productiva",
      fetchImpl,
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({ redirect: "error" }),
    );

    await expect(
      descargarImagenPublicaConLimites({
        url: "https://externa.test/imagen.jpg",
        clasificar: () => "externa",
        fetchImpl,
      }),
    ).rejects.toMatchObject({
      codigo: "DESCARGA_INVALIDA",
    });
  });

  it("rechaza una respuesta que cambió de URL", async () => {
    await expect(
      descargarImagenPublicaConLimites({
        url: URL,
        clasificar: () => "productiva",
        fetchImpl: vi
          .fn<typeof fetch>()
          .mockResolvedValue(
            respuesta(
              new Uint8Array([0xff, 0xd8, 0xff]),
              "https://otra.test/x",
            ),
          ),
      }),
    ).rejects.toMatchObject({ codigo: "DESCARGA_INVALIDA" });
  });

  it("cancela una descarga que supera el tiempo máximo", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(
      async (_url, opciones) =>
        await new Promise<Response>((_resolve, reject) => {
          opciones?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Abortada", "AbortError")),
          );
        }),
    );
    const descarga = descargarImagenPublicaConLimites({
      url: URL,
      clasificar: () => "productiva",
      fetchImpl,
      timeoutMs: 50,
    });
    const expectativa = expect(descarga).rejects.toMatchObject({
      name: "AbortError",
    });
    await vi.advanceTimersByTimeAsync(51);
    await expectativa;
  });
});
