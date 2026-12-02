import { config } from "dotenv";
import { defineConfig } from "prisma/config";

import { obtenerConfiguracionBaseDatosOpcional } from "./src/lib/configuracion-base-datos";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const configuracionBaseDatos = obtenerConfiguracionBaseDatosOpcional();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(configuracionBaseDatos
    ? { datasource: { url: configuracionBaseDatos.directUrl } }
    : {}),
});
