import { describe, expect, it } from "vitest";

import {
  ErrorConfiguracionBaseDatos,
  resolverConfiguracionBaseDatos,
  type CodigoConfiguracionBaseDatos,
  type EntornoIdentidadBaseDatos,
} from "./identidad-base-datos";

const ENDPOINT_DESARROLLO = "ep-development-example";
const ENDPOINT_PRODUCCION = "ep-production-example";
const CLAVE_SECRETA = "clave-super-secreta";

function entornoValido(
  cambios: Partial<EntornoIdentidadBaseDatos> = {},
): EntornoIdentidadBaseDatos {
  return {
    DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
    DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
    DATABASE_EXPECTED_ENDPOINT_ID: ENDPOINT_DESARROLLO,
    DATABASE_EXPECTED_NAME: "neondb",
    DATABASE_PRODUCTION_ENDPOINT_ID: ENDPOINT_PRODUCCION,
    ...cambios,
  };
}

function esperarCodigo(
  entorno: EntornoIdentidadBaseDatos,
  codigo: CodigoConfiguracionBaseDatos,
) {
  try {
    resolverConfiguracionBaseDatos(entorno);
    throw new Error("La configuración debía ser rechazada");
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorConfiguracionBaseDatos);
    expect((error as ErrorConfiguracionBaseDatos).codigo).toBe(codigo);
    expect((error as Error).message).not.toContain(CLAVE_SECRETA);
    expect((error as Error).message).not.toContain("usuario");
    expect((error as Error).message).not.toContain("postgresql://");
  }
}

describe("identidad de PostgreSQL/Neon", () => {
  it("acepta las conexiones directa y pooler del mismo endpoint local", () => {
    expect(resolverConfiguracionBaseDatos(entornoValido())).toMatchObject({
      endpointId: ENDPOINT_DESARROLLO,
      nombreBase: "neondb",
      region: "sa-east-1",
      proveedor: "aws",
      contexto: "local",
    });
  });

  it.each(["development", "preview"] as const)(
    "acepta desarrollo en Vercel %s",
    (vercelEnv) => {
      expect(
        resolverConfiguracionBaseDatos(
          entornoValido({ VERCEL: "1", VERCEL_ENV: vercelEnv }),
        ),
      ).toMatchObject({ contexto: vercelEnv });
    },
  );

  it("acepta producción únicamente en Vercel Production", () => {
    const host = `${ENDPOINT_PRODUCCION}.sa-east-1.aws.neon.tech`;
    expect(
      resolverConfiguracionBaseDatos(
        entornoValido({
          DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_PRODUCCION}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=verify-full&channel_binding=require`,
          DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${host}/neondb?sslmode=verify-full&channel_binding=require`,
          DATABASE_EXPECTED_ENDPOINT_ID: ENDPOINT_PRODUCCION,
          VERCEL: "1",
          VERCEL_ENV: "production",
        }),
      ),
    ).toMatchObject({ contexto: "production" });
  });

  it.each([
    ["sin variables", {}, "VARIABLES_AUSENTES"],
    [
      "configuración parcial",
      { DIRECT_URL: undefined },
      "VARIABLES_INCOMPLETAS",
    ],
    [
      "protocolo ajeno",
      { DATABASE_URL: "https://ejemplo.test/neondb?sslmode=require" },
      "PROTOCOLO_INVALIDO",
    ],
    [
      "credenciales ausentes",
      {
        DATABASE_URL: `postgresql://${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
      },
      "CREDENCIALES_AUSENTES",
    ],
    [
      "dominio anexado",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech.evil.test/neondb?sslmode=require`,
      },
      "HOST_INVALIDO",
    ],
    [
      "endpoint sólo parcialmente coincidente",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-otro-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-otro.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
      },
      "ENDPOINT_NO_ESPERADO",
    ],
    [
      "pooler ausente en DATABASE_URL",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
      },
      "MODALIDAD_INVALIDA",
    ],
    [
      "pooler presente en DIRECT_URL",
      {
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
      },
      "MODALIDAD_INVALIDA",
    ],
    [
      "endpoint directo diferente",
      {
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@ep-other-example.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
      },
      "CONEXIONES_CONTRADICTORIAS",
    ],
    [
      "región diferente",
      {
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}.us-east-1.aws.neon.tech/neondb?sslmode=require`,
      },
      "CONEXIONES_CONTRADICTORIAS",
    ],
    [
      "proveedor diferente",
      {
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}.sa-east-1.azure.neon.tech/neondb?sslmode=require`,
      },
      "CONEXIONES_CONTRADICTORIAS",
    ],
    [
      "base diferente",
      {
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}.sa-east-1.aws.neon.tech/otra?sslmode=require`,
      },
      "CONEXIONES_CONTRADICTORIAS",
    ],
    [
      "base no autorizada",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/otra?sslmode=require`,
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}.sa-east-1.aws.neon.tech/otra?sslmode=require`,
      },
      "BASE_NO_AUTORIZADA",
    ],
    [
      "puerto alternativo",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech:6543/neondb?sslmode=require`,
      },
      "PUERTO_INVALIDO",
    ],
    [
      "TLS ausente",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb`,
      },
      "TLS_INVALIDO",
    ],
    [
      "TLS debilitado",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=disable`,
      },
      "TLS_INVALIDO",
    ],
    [
      "sslmode duplicado",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&sslmode=disable`,
      },
      "PARAMETROS_INVALIDOS",
    ],
    [
      "override de host",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&host=evil.test`,
      },
      "PARAMETROS_INVALIDOS",
    ],
    [
      "parámetro options",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&options=-csearch_path%3Dpublic`,
      },
      "PARAMETROS_INVALIDOS",
    ],
    [
      "channel binding debilitado",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=disable`,
      },
      "TLS_INVALIDO",
    ],
    [
      "path adicional",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb/otra?sslmode=require`,
      },
      "BASE_NO_AUTORIZADA",
    ],
    [
      "fragmento",
      {
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_DESARROLLO}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require#secreto`,
      },
      "PARAMETROS_INVALIDOS",
    ],
  ] as const)("rechaza %s", (_nombre, cambios, codigo) => {
    const entorno =
      Object.keys(cambios).length === 0
        ? cambios
        : entornoValido(cambios as Partial<EntornoIdentidadBaseDatos>);
    esperarCodigo(
      entorno as EntornoIdentidadBaseDatos,
      codigo as CodigoConfiguracionBaseDatos,
    );
  });

  it("bloquea producción desde local aunque todas las identidades coincidan", () => {
    esperarCodigo(
      entornoValido({
        DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_PRODUCCION}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
        DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_PRODUCCION}.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
        DATABASE_EXPECTED_ENDPOINT_ID: ENDPOINT_PRODUCCION,
      }),
      "PRODUCCION_BLOQUEADA",
    );
  });

  it.each(["development", "preview"] as const)(
    "bloquea producción desde Vercel %s",
    (vercelEnv) => {
      esperarCodigo(
        entornoValido({
          DATABASE_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_PRODUCCION}-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
          DIRECT_URL: `postgresql://usuario:${CLAVE_SECRETA}@${ENDPOINT_PRODUCCION}.sa-east-1.aws.neon.tech/neondb?sslmode=require`,
          DATABASE_EXPECTED_ENDPOINT_ID: ENDPOINT_PRODUCCION,
          VERCEL: "1",
          VERCEL_ENV: vercelEnv,
        }),
        "PRODUCCION_BLOQUEADA",
      );
    },
  );

  it("bloquea desarrollo desde Vercel Production", () => {
    esperarCodigo(
      entornoValido({ VERCEL: "1", VERCEL_ENV: "production" }),
      "ENDPOINT_NO_ESPERADO",
    );
  });

  it.each([
    { VERCEL: "1" },
    { VERCEL: "1", VERCEL_ENV: "otro" },
    { VERCEL_ENV: "preview" },
  ])("rechaza un contexto ambiguo: %o", (cambios) => {
    esperarCodigo(entornoValido(cambios), "CONTEXTO_INVALIDO");
  });
});
