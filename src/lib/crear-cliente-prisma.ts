import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "@/generated/prisma/client";
import type { UrlBaseDatosValidada } from "@/domain/identidad-base-datos";

export function crearClientePrisma(urlBaseDeDatos: UrlBaseDatosValidada) {
  const adaptador = new PrismaNeon({ connectionString: urlBaseDeDatos });

  return new PrismaClient({ adapter: adaptador });
}
