import Image from "next/image";
import { EnlaceDeWhatsapp } from "@/components/layout/enlace-de-whatsapp";
import { Contenedor, TituloDeSeccion } from "@/components/ui/contenedor";
import { BOTON } from "@/components/ui/estilos";
import { IconoWhatsapp } from "@/components/ui/iconos";
import { CONFIANZA } from "@/lib/contenido/home";
import { FOTO_DE_PASOS, PASOS, VALORES } from "@/lib/contenido/propietarios";

// Las secciones de /propietarios debajo del hero. Todas estáticas: el texto
// sale de lib/contenido/propietarios.ts y solo el link de WhatsApp se resuelve
// por request (EnlaceDeWhatsapp).

const MENSAJE_DE_WHATSAPP = "Hola, quiero vender o alquilar mi propiedad.";

// "Te conocemos a vos…": título a la izquierda y tres valores a la derecha
// desde desktop (5/7 de la grilla); apilados en mobile. El título y el texto
// de cada valor van lado a lado recién en `xl`: a 1069 la columna de 7/12 no
// alcanza para los 260px del título más el texto.
export function Valores() {
  return (
    <section aria-labelledby="valores" className="pt-14 lg:pt-28">
      <Contenedor className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-20">
        <div className="lg:col-span-5">
          <TituloDeSeccion id="valores">Te conocemos a vos y a quien entra a tu propiedad</TituloDeSeccion>
        </div>
        <ul className="flex flex-col lg:col-span-7">
          {VALORES.map((valor) => (
            <li
              key={valor.titulo}
              className="flex flex-col gap-1.5 border-t border-ink py-4.5 lg:gap-2 lg:py-7 xl:flex-row xl:gap-8"
            >
              <h3 className="text-title-sm lg:text-title-lg xl:w-65 xl:flex-none">{valor.titulo}</h3>
              <p className="text-body text-ink-soft lg:text-body-lg">{valor.texto}</p>
            </li>
          ))}
        </ul>
      </Contenedor>
    </section>
  );
}

// "Así de simple": foto arriba en mobile, a la izquierda desde desktop.
export function Pasos() {
  return (
    <section aria-labelledby="pasos" className="pt-12 lg:pt-28">
      <Contenedor>
        <div className="flex flex-col bg-surface lg:grid lg:grid-cols-2">
          <div className="relative aspect-16/10 bg-stone lg:aspect-auto lg:min-h-120">
            <Image
              src={FOTO_DE_PASOS}
              alt=""
              fill
              sizes="(min-width: 1069px) 50vw, 100vw"
              // TODO: foto propia (ver lib/contenido/propietarios.ts).
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-5 px-5 py-6 lg:gap-7 lg:p-16">
            <h2 id="pasos" className="text-heading-sm font-light lg:text-display-sm">
              Así de simple
            </h2>
            <ol className="flex flex-col gap-5 lg:gap-7">
              {PASOS.map((paso, i) => (
                <li key={paso.titulo} className="flex gap-2 lg:gap-3">
                  {/* El número es decorativo: la lista ordenada ya lo dice. */}
                  <span
                    aria-hidden="true"
                    className="w-9 flex-none pt-0.75 text-small tracking-widest text-ink-soft tabular-nums lg:w-12 lg:pt-1.25 lg:text-ui"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="flex flex-col gap-0.5 lg:gap-1">
                    <h3 className="text-title-sm lg:text-title">{paso.titulo}</h3>
                    <p className="text-ui text-ink-soft lg:text-body-lg">{paso.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Contenedor>
    </section>
  );
}

// Una reseña, la misma que encabeza las de la home. Mientras no esté
// confirmada lleva la marca "de ejemplo" (ver `CONFIANZA`).
export function Testimonio() {
  const reseña = CONFIANZA.reseñas[0];

  return (
    <section aria-label="Lo que dicen nuestros clientes" className="pt-12 lg:pt-28">
      <Contenedor>
        <figure className="flex max-w-200 flex-col gap-2.5 lg:gap-4.5">
          <blockquote className="text-title leading-normal font-light text-pretty lg:text-heading lg:leading-snug">
            “{reseña.texto}”
          </blockquote>
          <figcaption className="flex flex-wrap items-center gap-3 text-small text-ink-soft lg:text-body">
            {reseña.autor}
            {CONFIANZA.confirmado ? null : (
              <span className="border border-dashed border-line-strong px-1.5 py-1 font-mono text-micro text-muted">
                reseña de ejemplo
              </span>
            )}
          </figcaption>
        </figure>
      </Contenedor>
    </section>
  );
}

// El cierre: WhatsApp para quien no quiere llenar el formulario. En mobile es
// solo el botón a todo el ancho, como en el diseño.
export function HablarDirecto() {
  return (
    <section aria-labelledby="hablar-directo" className="pt-10 pb-12 lg:pt-24 lg:pb-24">
      <Contenedor className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:border-t lg:border-ink lg:pt-10">
        <h2 id="hablar-directo" className="sr-only text-heading font-light lg:not-sr-only">
          ¿Preferís hablar directamente?
        </h2>
        {/* Envuelto: el ancho cambia por breakpoint y no se pisa una variante
            de BOTON desde afuera. */}
        <div className="flex flex-col">
          <EnlaceDeWhatsapp mensaje={MENSAJE_DE_WHATSAPP} className={`${BOTON.oscuro} gap-2.5`}>
            <IconoWhatsapp className="size-4.5 text-whatsapp" />
            Escribinos por WhatsApp
          </EnlaceDeWhatsapp>
        </div>
      </Contenedor>
    </section>
  );
}
