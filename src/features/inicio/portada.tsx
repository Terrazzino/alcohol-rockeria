import Image from "next/image";

import { TarjetaProducto } from "@/components/tarjeta-producto";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Section } from "@/components/ui/section";
import type { ProductoPublico } from "@/domain/catalogo-publico";
import type { ConfiguracionPublica } from "@/domain/inicio";
import { crearUrlWhatsappGeneral } from "@/domain/whatsapp";

export function HeroInicio({
  configuracion,
}: {
  configuracion: ConfiguracionPublica | null;
}) {
  return (
    <section
      id="inicio"
      className="relative isolate overflow-hidden border-b border-border"
    >
      <div className="absolute inset-0 -z-20 bg-background" />
      <div className="absolute inset-0 -z-10 bg-grain opacity-35" />
      <div
        aria-hidden="true"
        className="absolute -right-36 top-8 -z-10 size-72 rounded-full bg-accent/10 blur-3xl sm:right-0 sm:size-[26rem]"
      />
      <Container className="grid items-center gap-8 py-10 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:py-16">
        <div className="min-w-0 max-w-3xl">
          <Badge variant="accent">Catálogo público</Badge>
          <h1 className="mt-4 break-words font-display text-[clamp(2.5rem,11vw,5.75rem)] font-bold uppercase leading-[0.9] tracking-[-0.02em] text-foreground sm:text-[clamp(3rem,9vw,5rem)] lg:text-[clamp(4rem,7.2vw,5.75rem)]">
            {configuracion?.nombreTienda ?? "Información por configurar"}
          </h1>
          {configuracion?.tituloPrincipal ||
          configuracion?.subtituloPrincipal ? (
            <>
              {configuracion.tituloPrincipal ? (
                <p className="mt-4 max-w-2xl font-display text-xl font-bold uppercase leading-tight tracking-wide text-accent sm:text-2xl lg:text-3xl">
                  {configuracion.tituloPrincipal}
                </p>
              ) : null}
              {configuracion.subtituloPrincipal ? (
                <p className="mt-2.5 max-w-xl text-sm font-medium leading-6 text-foreground-secondary sm:text-base sm:leading-7">
                  {configuracion.subtituloPrincipal}
                </p>
              ) : null}
            </>
          ) : null}
          <div className="mt-6 flex max-w-full flex-col gap-2.5 sm:flex-row">
            <a
              href="#productos"
              className={buttonStyles({
                size: "md",
                className: "w-full sm:w-auto",
              })}
            >
              Explorar productos <span aria-hidden="true">↓</span>
            </a>
            <a
              href="#categorias"
              className={buttonStyles({
                variant: "secondary",
                size: "md",
                className: "w-full sm:w-auto",
              })}
            >
              Ver categorías
            </a>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[13rem] min-w-0 sm:max-w-xs md:max-w-[15rem] lg:max-w-md">
          <div className="absolute inset-12 rounded-full bg-accent/12 blur-3xl" />
          <Image
            src="/branding/alcohol-rockeria-logo.png"
            alt={
              configuracion?.nombreTienda
                ? `Logo de ${configuracion.nombreTienda}`
                : "Logo del comercio"
            }
            width={640}
            height={640}
            className="relative h-auto w-full object-contain drop-shadow-[0_18px_45px_rgba(242,196,0,0.13)]"
            priority
          />
        </div>
      </Container>
    </section>
  );
}

export function ProductosDestacadosInicio({
  productos,
}: {
  productos: ProductoPublico[];
}) {
  return (
    <Section
      id="destacados"
      className="border-y border-border bg-background-secondary"
      eyebrow="Selección del local"
      title="Productos destacados"
      description="Una selección del local para empezar a explorar."
      action={
        <a
          href="#productos"
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          Ver catálogo completo
        </a>
      }
    >
      {productos.length > 0 ? (
        <div className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
          {productos.map((producto) => (
            <TarjetaProducto key={producto.id} producto={producto} />
          ))}
        </div>
      ) : (
        <EmptyState
          density="compact"
          title="No hay productos destacados"
          description="Los productos marcados como destacados aparecerán aquí cuando estén publicados."
          action={
            <a href="#productos" className={buttonStyles()}>
              Explorar catálogo
            </a>
          }
        />
      )}
    </Section>
  );
}

export function TrayectoriaInicio({
  configuracion,
}: {
  configuracion: ConfiguracionPublica | null;
}) {
  if (!configuracion?.textoHistoria) return null;

  return (
    <Section
      id="historia"
      eyebrow="Trayectoria"
      title="Nuestra historia"
      className="relative overflow-hidden"
      contentClassName="relative"
    >
      <div className="absolute inset-0 -z-10 bg-grain opacity-20" />
      {configuracion ? (
        <div className="grid gap-4 border-l-2 border-accent pl-4 sm:pl-6 lg:grid-cols-[0.55fr_1.45fr] lg:items-start">
          {configuracion.tituloPrincipal ? (
            <p className="font-display text-2xl font-bold uppercase leading-none tracking-wide text-accent sm:text-3xl lg:text-4xl">
              {configuracion.tituloPrincipal}
            </p>
          ) : null}
          <p className="whitespace-pre-line text-sm leading-7 text-foreground-secondary sm:text-base">
            {configuracion.textoHistoria}
          </p>
        </div>
      ) : (
        <EmptyState
          density="compact"
          title="Historia por configurar"
          description="La trayectoria del comercio aparecerá cuando se cargue su configuración pública."
        />
      )}
    </Section>
  );
}

export function InformacionLocalInicio({
  configuracion,
}: {
  configuracion: ConfiguracionPublica | null;
}) {
  if (
    !configuracion?.direccion &&
    !configuracion?.urlMaps &&
    !configuracion?.horarios
  ) {
    return null;
  }

  return (
    <Section
      id="local"
      className="border-y border-border bg-background-secondary"
      eyebrow="El local"
      title="Información para visitarnos"
    >
      {configuracion ? (
        <div className="grid gap-4 md:grid-cols-2">
          {configuracion.direccion || configuracion.urlMaps ? (
            <Card>
              <CardContent>
                {configuracion.direccion ? (
                  <>
                    <p className="eyebrow">Dirección</p>
                    <p className="mt-2.5 whitespace-pre-line text-base font-semibold leading-6 text-foreground">
                      {configuracion.direccion}
                    </p>
                  </>
                ) : null}
                {configuracion.urlMaps ? (
                  <a
                    href={configuracion.urlMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({
                      variant: "secondary",
                      size: "sm",
                      className: "mt-4 min-h-11 w-full sm:min-h-10 sm:w-auto",
                    })}
                  >
                    Abrir en Maps
                  </a>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
          {configuracion.horarios ? (
            <Card>
              <CardContent>
                <p className="eyebrow">Horarios</p>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-6 text-foreground-secondary sm:text-base">
                  {configuracion.horarios}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : (
        <EmptyState
          density="compact"
          title="Información del local no disponible"
          description="La dirección y los horarios aparecerán cuando se complete la configuración del comercio."
        />
      )}
    </Section>
  );
}

export function ContactoInicio({
  configuracion,
}: {
  configuracion: ConfiguracionPublica | null;
}) {
  const urlWhatsapp = crearUrlWhatsappGeneral(
    configuracion?.numeroWhatsapp ?? null,
  );
  if (
    !configuracion?.textoContacto &&
    !configuracion?.urlInstagram &&
    !urlWhatsapp
  ) {
    return null;
  }

  return (
    <Section
      id="contacto"
      eyebrow="Contacto"
      title="Hablemos"
      description={configuracion?.textoContacto ?? undefined}
    >
      {configuracion ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {configuracion.urlInstagram ? (
            <a
              href={configuracion.urlInstagram}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-24 items-center justify-between gap-4 rounded-sm border border-border bg-surface p-4 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <span>
                <span className="eyebrow">Redes</span>
                <span className="mt-1.5 block font-display text-xl font-bold uppercase tracking-wide group-hover:text-accent">
                  Instagram
                </span>
              </span>
              <span aria-hidden="true" className="text-2xl text-accent">
                ↗
              </span>
            </a>
          ) : null}
          {urlWhatsapp && (
            <a
              href={urlWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-24 items-center justify-between gap-4 rounded-sm border border-border bg-surface p-4 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <span>
                <span className="eyebrow">Consultas</span>
                <span className="mt-1.5 block font-display text-xl font-bold uppercase tracking-wide group-hover:text-accent">
                  WhatsApp
                </span>
              </span>
              <span aria-hidden="true" className="text-2xl text-accent">
                ↗
              </span>
            </a>
          )}
        </div>
      ) : (
        <EmptyState
          density="compact"
          title="Canales de contacto por configurar"
          description="Instagram y WhatsApp aparecerán cuando el comercio complete su configuración."
        />
      )}
    </Section>
  );
}
