import { describe, expect, it } from "vitest";

import {
  normalizarNumeroWhatsapp,
  validarConfiguracionTienda,
  validarSeccionConfiguracionTienda,
} from "./configuracion-tienda";

const configuracionValida = {
  nombreTienda: "Alcohol Rockería",
  tituloPrincipal: "Desde 1990 junto al Rock",
  subtituloPrincipal: "La primer rockería de Rosario",
  numeroWhatsapp: "+54 9 341 555-1234",
  urlInstagram: "https://www.instagram.com/alcoholrockeria/",
  direccion: "Córdoba 1234, Rosario",
  urlMaps: "https://maps.app.goo.gl/ejemplo",
  horarios: "Lunes a sábados de 10 a 19 hs.",
  textoHistoria: "Más de tres décadas acompañando al rock.",
  textoContacto: "Escribinos para consultar disponibilidad.",
};

describe("normalizarNumeroWhatsapp", () => {
  it("elimina formato visual y conserva los dígitos internacionales", () => {
    expect(normalizarNumeroWhatsapp(" +54 (9) 341-555-1234 ")).toBe(
      "5493415551234",
    );
  });
});

describe("validarConfiguracionTienda", () => {
  it("normaliza textos y WhatsApp", () => {
    const resultado = validarConfiguracionTienda({
      ...configuracionValida,
      nombreTienda: "  Alcohol Rockería  ",
      tituloPrincipal: "  Desde 1990 junto al Rock  ",
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.nombreTienda).toBe("Alcohol Rockería");
      expect(resultado.data.tituloPrincipal).toBe("Desde 1990 junto al Rock");
      expect(resultado.data.numeroWhatsapp).toBe("5493415551234");
    }
  });

  it("acepta Instagram y Maps con HTTPS", () => {
    expect(validarConfiguracionTienda(configuracionValida).success).toBe(true);
  });

  it("convierte campos vacíos en null", () => {
    const resultado = validarConfiguracionTienda({
      ...configuracionValida,
      nombreTienda: " ",
      horarios: "",
      textoHistoria: "  ",
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.nombreTienda).toBeNull();
      expect(resultado.data.horarios).toBeNull();
      expect(resultado.data.textoHistoria).toBeNull();
    }
  });

  it("permite guardar únicamente WhatsApp", () => {
    const resultado = validarSeccionConfiguracionTienda("contacto", {
      numeroWhatsapp: "+54 9 341 555-1234",
      urlInstagram: "",
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data).toEqual({
        numeroWhatsapp: "5493415551234",
        urlInstagram: null,
      });
    }
  });

  it("permite guardar únicamente el nombre", () => {
    const resultado = validarSeccionConfiguracionTienda("identidad", {
      nombreTienda: "Alcohol Rockería",
      tituloPrincipal: "",
      subtituloPrincipal: "",
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data).toEqual({
        nombreTienda: "Alcohol Rockería",
        tituloPrincipal: null,
        subtituloPrincipal: null,
      });
    }
  });

  it("una sección ignora campos ajenos y no puede sobrescribirlos", () => {
    const resultado = validarSeccionConfiguracionTienda("contacto", {
      numeroWhatsapp: "5493415551234",
      urlInstagram: "",
      nombreTienda: "valor desactualizado",
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data).not.toHaveProperty("nombreTienda");
      expect(Object.keys(resultado.data)).toEqual([
        "numeroWhatsapp",
        "urlInstagram",
      ]);
    }
  });

  it("rechaza WhatsApp corto, largo o con letras", () => {
    for (const numeroWhatsapp of [
      "1234567",
      "1234567890123456",
      "+54 341 ROCK",
    ]) {
      expect(
        validarConfiguracionTienda({
          ...configuracionValida,
          numeroWhatsapp,
        }).success,
      ).toBe(false);
    }
  });

  it("rechaza protocolos no web y URLs ajenas a Instagram", () => {
    expect(
      validarConfiguracionTienda({
        ...configuracionValida,
        urlMaps: "no-es-una-url",
      }).success,
    ).toBe(false);
    expect(
      validarConfiguracionTienda({
        ...configuracionValida,
        urlMaps: "javascript:alert(1)",
      }).success,
    ).toBe(false);
    expect(
      validarConfiguracionTienda({
        ...configuracionValida,
        urlInstagram: "https://ejemplo.com/alcoholrockeria",
      }).success,
    ).toBe(false);
  });

  it("aplica los límites de longitud definidos", () => {
    expect(
      validarConfiguracionTienda({
        ...configuracionValida,
        nombreTienda: "a".repeat(101),
        textoContacto: "a".repeat(2001),
      }).success,
    ).toBe(false);
  });
});
