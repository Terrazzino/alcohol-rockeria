import "server-only";

import { obtenerConfiguracionBaseDatos } from "@/lib/configuracion-base-datos";
import { crearClientePrisma } from "@/lib/crear-cliente-prisma";

const configuracionBaseDatos = obtenerConfiguracionBaseDatos();

const globalPrisma = globalThis as unknown as {
  clientePrisma?: ReturnType<typeof crearClientePrisma>;
};

export const clientePrisma =
  globalPrisma.clientePrisma ??
  crearClientePrisma(configuracionBaseDatos.databaseUrl);

if (process.env.NODE_ENV !== "production") {
  globalPrisma.clientePrisma = clientePrisma;
}
