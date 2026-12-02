"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  ConfiguracionTiendaEditable,
  SeccionConfiguracionTienda,
} from "@/domain/configuracion-tienda";
import {
  accionGuardarSeccionConfiguracion,
  type EstadoFormularioConfiguracion,
} from "@/features/configuracion/acciones";

const estadoInicial: EstadoFormularioConfiguracion = {};

function MensajeGuardado({
  estado,
}: {
  estado: EstadoFormularioConfiguracion;
}) {
  if (!estado.mensaje) return null;

  return (
    <p
      role={estado.exito ? "status" : "alert"}
      className={
        estado.exito
          ? "rounded-sm border border-success/40 bg-success-soft p-3 text-sm text-success"
          : "rounded-sm border border-error/40 bg-error-soft p-3 text-sm text-error-light"
      }
    >
      {estado.mensaje}
    </p>
  );
}

function FormularioSeccion({
  seccion,
  titulo,
  descripcion,
  textoBoton,
  children,
}: {
  seccion: SeccionConfiguracionTienda;
  titulo: string;
  descripcion: string;
  textoBoton: string;
  children: (estado: EstadoFormularioConfiguracion) => React.ReactNode;
}) {
  const accionSeccion = accionGuardarSeccionConfiguracion.bind(null, seccion);
  const [estado, accion, pendiente] = useActionState(
    accionSeccion,
    estadoInicial,
  );

  return (
    <form
      action={accion}
      noValidate
      className="grid content-start overflow-hidden rounded-sm border border-border bg-surface shadow-card"
    >
      <header className="border-b border-border px-4 py-3.5 sm:px-5">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide sm:text-xl">
          {titulo}
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">{descripcion}</p>
      </header>
      <div className="grid gap-3.5 p-4 sm:p-5">{children(estado)}</div>
      <div className="grid gap-3 border-t border-border bg-background-secondary/40 p-4 sm:flex sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <MensajeGuardado estado={estado} />
        <Button
          type="submit"
          disabled={pendiente}
          className="w-full shrink-0 sm:ml-auto sm:w-auto"
        >
          {pendiente ? "Guardando…" : textoBoton}
        </Button>
      </div>
    </form>
  );
}

export function FormularioConfiguracion({
  configuracion,
}: {
  configuracion: ConfiguracionTiendaEditable | null;
}) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <FormularioSeccion
        seccion="identidad"
        titulo="Identidad y portada"
        descripcion="Todos los campos son opcionales. Sólo se actualiza esta sección."
        textoBoton="Guardar identidad"
      >
        {(estado) => (
          <>
            <Input
              id="nombreTienda"
              name="nombreTienda"
              label="Nombre del comercio"
              defaultValue={configuracion?.nombreTienda ?? ""}
              error={estado.errores?.nombreTienda}
              maxLength={100}
              autoComplete="organization"
              density="compact"
            />
            <Input
              id="tituloPrincipal"
              name="tituloPrincipal"
              label="Título principal"
              defaultValue={configuracion?.tituloPrincipal ?? ""}
              error={estado.errores?.tituloPrincipal}
              maxLength={160}
              density="compact"
            />
            <Input
              id="subtituloPrincipal"
              name="subtituloPrincipal"
              label="Subtítulo principal"
              defaultValue={configuracion?.subtituloPrincipal ?? ""}
              error={estado.errores?.subtituloPrincipal}
              maxLength={300}
              density="compact"
            />
          </>
        )}
      </FormularioSeccion>

      <FormularioSeccion
        seccion="contacto"
        titulo="Contacto y redes"
        descripcion="Podés guardar sólo WhatsApp, sólo Instagram o ambos."
        textoBoton="Guardar contacto"
      >
        {(estado) => (
          <>
            <Input
              id="numeroWhatsapp"
              name="numeroWhatsapp"
              type="tel"
              inputMode="tel"
              label="Número de WhatsApp"
              defaultValue={configuracion?.numeroWhatsapp ?? ""}
              error={estado.errores?.numeroWhatsapp}
              hint="Incluí el código de país. Se guardarán solamente los dígitos."
              placeholder="+54 9 341 555-1234"
              autoComplete="tel"
              density="compact"
            />
            <Input
              id="urlInstagram"
              name="urlInstagram"
              type="url"
              label="URL de Instagram"
              defaultValue={configuracion?.urlInstagram ?? ""}
              error={estado.errores?.urlInstagram}
              placeholder="https://www.instagram.com/alcoholrockeria/"
              maxLength={2048}
              autoComplete="url"
              density="compact"
            />
          </>
        )}
      </FormularioSeccion>

      <FormularioSeccion
        seccion="ubicacion"
        titulo="Ubicación y horarios"
        descripcion="Completá únicamente los datos que quieras mostrar."
        textoBoton="Guardar ubicación"
      >
        {(estado) => (
          <>
            <Input
              id="direccion"
              name="direccion"
              label="Dirección"
              defaultValue={configuracion?.direccion ?? ""}
              error={estado.errores?.direccion}
              maxLength={300}
              autoComplete="street-address"
              density="compact"
            />
            <Input
              id="urlMaps"
              name="urlMaps"
              type="url"
              label="URL de Maps"
              defaultValue={configuracion?.urlMaps ?? ""}
              error={estado.errores?.urlMaps}
              placeholder="https://maps.app.goo.gl/…"
              maxLength={2048}
              density="compact"
            />
            <Textarea
              id="horarios"
              name="horarios"
              label="Horarios"
              defaultValue={configuracion?.horarios ?? ""}
              error={estado.errores?.horarios}
              maxLength={1000}
              rows={3}
              density="compact"
            />
          </>
        )}
      </FormularioSeccion>

      <FormularioSeccion
        seccion="institucional"
        titulo="Historia e información institucional"
        descripcion="Estos textos son independientes y pueden quedar vacíos."
        textoBoton="Guardar información"
      >
        {(estado) => (
          <>
            <Textarea
              id="textoHistoria"
              name="textoHistoria"
              label="Historia"
              defaultValue={configuracion?.textoHistoria ?? ""}
              error={estado.errores?.textoHistoria}
              maxLength={5000}
              rows={4}
              density="compact"
            />
            <Textarea
              id="textoContacto"
              name="textoContacto"
              label="Texto de contacto"
              defaultValue={configuracion?.textoContacto ?? ""}
              error={estado.errores?.textoContacto}
              maxLength={2000}
              rows={3}
              density="compact"
            />
          </>
        )}
      </FormularioSeccion>
    </div>
  );
}
