import { z } from "zod";

export interface ConfiguracionTiendaEditable {
  nombreTienda: string | null;
  tituloPrincipal: string | null;
  subtituloPrincipal: string | null;
  numeroWhatsapp: string | null;
  urlInstagram: string | null;
  direccion: string | null;
  urlMaps: string | null;
  horarios: string | null;
  textoHistoria: string | null;
  textoContacto: string | null;
  actualizadoEn: Date;
}

export function normalizarNumeroWhatsapp(valor: string) {
  return valor.trim().replace(/[\s()+-]/g, "");
}

const esquemaNumeroWhatsappPresente = z
  .string()
  .transform(normalizarNumeroWhatsapp)
  .pipe(
    z
      .string()
      .regex(
        /^\d{8,15}$/,
        "Ingresá entre 8 y 15 dígitos, incluyendo el código de país.",
      ),
  );

export function obtenerNumeroWhatsappValido(valor: unknown): string | null {
  const resultado = esquemaNumeroWhatsappPresente.safeParse(valor);
  return resultado.success ? resultado.data : null;
}

function obtenerUrl(valor: string) {
  try {
    return new URL(valor);
  } catch {
    return null;
  }
}

function vacioANull(valor: unknown) {
  return typeof valor === "string" && valor.trim() === "" ? null : valor;
}

const esquemaTextoOpcional = (campo: string, maximo: number) =>
  z.preprocess(
    vacioANull,
    z
      .string({ error: `Ingresá ${campo}.` })
      .trim()
      .max(maximo, `${campo} no puede superar ${maximo} caracteres.`)
      .nullable(),
  );

const esquemaUrlHttpPresente = (campo: string) =>
  z
    .string({ error: `Ingresá ${campo}.` })
    .trim()
    .max(2048, `${campo} no puede superar 2048 caracteres.`)
    .url(`Ingresá una URL válida para ${campo}.`)
    .refine((valor) => {
      const protocolo = obtenerUrl(valor)?.protocol;
      return protocolo === "https:" || protocolo === "http:";
    }, `${campo} debe usar http:// o https://.`);

const esquemaUrlHttpOpcional = (campo: string) =>
  z.preprocess(vacioANull, esquemaUrlHttpPresente(campo).nullable());

const esquemaInstagramOpcional = z.preprocess(
  vacioANull,
  esquemaUrlHttpPresente("la URL de Instagram")
    .refine((valor) => {
      const host = obtenerUrl(valor)?.hostname.toLowerCase();
      return (
        host === "instagram.com" || Boolean(host?.endsWith(".instagram.com"))
      );
    }, "Ingresá una URL perteneciente a Instagram.")
    .nullable(),
);

const esquemaNumeroWhatsappOpcional = z.preprocess(
  vacioANull,
  esquemaNumeroWhatsappPresente.nullable(),
);

const campos = {
  nombreTienda: esquemaTextoOpcional("el nombre del comercio", 100),
  tituloPrincipal: esquemaTextoOpcional("el título principal", 160),
  subtituloPrincipal: esquemaTextoOpcional("el subtítulo principal", 300),
  numeroWhatsapp: esquemaNumeroWhatsappOpcional,
  urlInstagram: esquemaInstagramOpcional,
  direccion: esquemaTextoOpcional("la dirección", 300),
  urlMaps: esquemaUrlHttpOpcional("la URL de Maps"),
  horarios: esquemaTextoOpcional("los horarios", 1000),
  textoHistoria: esquemaTextoOpcional("el texto de historia", 5000),
  textoContacto: esquemaTextoOpcional("el texto de contacto", 2000),
};

export const esquemaConfiguracionTienda = z.object(campos);

export const seccionesConfiguracionTienda = {
  identidad: ["nombreTienda", "tituloPrincipal", "subtituloPrincipal"],
  contacto: ["numeroWhatsapp", "urlInstagram"],
  ubicacion: ["direccion", "urlMaps", "horarios"],
  institucional: ["textoHistoria", "textoContacto"],
} as const;

const esquemasSeccion = {
  identidad: z.object({
    nombreTienda: campos.nombreTienda,
    tituloPrincipal: campos.tituloPrincipal,
    subtituloPrincipal: campos.subtituloPrincipal,
  }),
  contacto: z.object({
    numeroWhatsapp: campos.numeroWhatsapp,
    urlInstagram: campos.urlInstagram,
  }),
  ubicacion: z.object({
    direccion: campos.direccion,
    urlMaps: campos.urlMaps,
    horarios: campos.horarios,
  }),
  institucional: z.object({
    textoHistoria: campos.textoHistoria,
    textoContacto: campos.textoContacto,
  }),
};

export type DatosConfiguracionTienda = z.infer<
  typeof esquemaConfiguracionTienda
>;
export type CampoConfiguracionTienda = keyof DatosConfiguracionTienda;
export type CambiosConfiguracionTienda = Partial<DatosConfiguracionTienda>;
export type SeccionConfiguracionTienda =
  keyof typeof seccionesConfiguracionTienda;
export type ErroresConfiguracionTienda = Partial<
  Record<CampoConfiguracionTienda, string>
>;

const camposConfiguracion = new Set<CampoConfiguracionTienda>([
  "nombreTienda",
  "tituloPrincipal",
  "subtituloPrincipal",
  "numeroWhatsapp",
  "urlInstagram",
  "direccion",
  "urlMaps",
  "horarios",
  "textoHistoria",
  "textoContacto",
]);

export function validarConfiguracionTienda(entrada: unknown) {
  return esquemaConfiguracionTienda.safeParse(entrada);
}

export function validarSeccionConfiguracionTienda(
  seccion: SeccionConfiguracionTienda,
  entrada: unknown,
) {
  return esquemasSeccion[seccion].safeParse(entrada);
}

export function normalizarCampoConfiguracionTienda<
  Campo extends CampoConfiguracionTienda,
>(campo: Campo, valor: unknown): DatosConfiguracionTienda[Campo] | null {
  const resultado = campos[campo].safeParse(valor);
  return resultado.success
    ? (resultado.data as DatosConfiguracionTienda[Campo])
    : null;
}

export function mapearErroresConfiguracionTienda(
  error: z.ZodError,
): ErroresConfiguracionTienda {
  return error.issues.reduce<ErroresConfiguracionTienda>((errores, issue) => {
    const campo = issue.path[0];
    if (
      typeof campo === "string" &&
      camposConfiguracion.has(campo as CampoConfiguracionTienda) &&
      !errores[campo as CampoConfiguracionTienda]
    ) {
      errores[campo as CampoConfiguracionTienda] = issue.message;
    }
    return errores;
  }, {});
}
