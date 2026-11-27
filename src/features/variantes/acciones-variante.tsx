"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { DialogoConfirmacion } from "@/components/admin/dialogo-confirmacion";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  accionEliminarVariante,
  type EstadoAccionVariante,
} from "@/features/variantes/acciones";

interface AccionesVarianteProps {
  productoId: string;
  id: string;
  nombre: string;
}

const estadoInicial: EstadoAccionVariante = {};

export function AccionesVariante({
  productoId,
  id,
  nombre,
}: AccionesVarianteProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [estadoEliminar, accionEliminar, eliminando] = useActionState(
    accionEliminarVariante.bind(null, productoId, id),
    estadoInicial,
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/admin/productos/${productoId}/variantes/${id}/editar`}
        className={buttonStyles({ variant: "secondary", size: "sm" })}
      >
        Editar
      </Link>
      <Button
        variant="danger"
        size="sm"
        onClick={() => setDialogoAbierto(true)}
      >
        Eliminar
      </Button>
      <form action={accionEliminar} className="hidden" id={`eliminar-${id}`} />
      <DialogoConfirmacion
        abierto={dialogoAbierto && !estadoEliminar.exito}
        titulo={`¿Eliminar la variante “${nombre}”?`}
        descripcion="Esta acción elimina únicamente esta variante. El producto y sus demás variantes no se modificarán."
        procesando={eliminando}
        mensajeError={estadoEliminar.exito ? undefined : estadoEliminar.mensaje}
        alCancelar={() => setDialogoAbierto(false)}
        alConfirmar={() => {
          const formulario = document.getElementById(
            `eliminar-${id}`,
          ) as HTMLFormElement | null;
          formulario?.requestSubmit();
        }}
      />
    </div>
  );
}
