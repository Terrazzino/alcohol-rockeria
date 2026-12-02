import {
  normalizarCampoConfiguracionTienda,
  type DatosConfiguracionTienda,
} from "./configuracion-tienda";

export type ConfiguracionPublica = DatosConfiguracionTienda;

export function normalizarConfiguracionPublica(
  valor: unknown,
): ConfiguracionPublica | null {
  if (!valor || typeof valor !== "object") return null;

  const entrada = valor as Record<string, unknown>;
  return {
    nombreTienda: normalizarCampoConfiguracionTienda(
      "nombreTienda",
      entrada.nombreTienda,
    ),
    tituloPrincipal: normalizarCampoConfiguracionTienda(
      "tituloPrincipal",
      entrada.tituloPrincipal,
    ),
    subtituloPrincipal: normalizarCampoConfiguracionTienda(
      "subtituloPrincipal",
      entrada.subtituloPrincipal,
    ),
    numeroWhatsapp: normalizarCampoConfiguracionTienda(
      "numeroWhatsapp",
      entrada.numeroWhatsapp,
    ),
    urlInstagram: normalizarCampoConfiguracionTienda(
      "urlInstagram",
      entrada.urlInstagram,
    ),
    direccion: normalizarCampoConfiguracionTienda(
      "direccion",
      entrada.direccion,
    ),
    urlMaps: normalizarCampoConfiguracionTienda("urlMaps", entrada.urlMaps),
    horarios: normalizarCampoConfiguracionTienda("horarios", entrada.horarios),
    textoHistoria: normalizarCampoConfiguracionTienda(
      "textoHistoria",
      entrada.textoHistoria,
    ),
    textoContacto: normalizarCampoConfiguracionTienda(
      "textoContacto",
      entrada.textoContacto,
    ),
  };
}
