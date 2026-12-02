import Link from "next/link";

import { EstadoVacioAdmin } from "@/components/admin/estado-vacio-admin";
import { buttonStyles } from "@/components/ui/button";

export default function BandaNoEncontrada() {
  return (
    <EstadoVacioAdmin
      titulo="Temática no encontrada"
      descripcion="La temática no existe o fue eliminada. Volvé al listado para continuar."
      accion={
        <Link href="/admin/bandas" className={buttonStyles()}>
          Volver a temáticas
        </Link>
      }
    />
  );
}
