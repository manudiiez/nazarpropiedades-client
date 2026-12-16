import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Canales, Consulta, ConsultaNueva, Oficina } from "@/components/contacto/secciones";
import { Equipo } from "@/components/equipo";
import { Encabezado } from "@/components/layout/encabezado";
import { Contenedor } from "@/components/ui/contenedor";
import { RUTA_CONTACTO } from "@/lib/forms/contacto";

// /contacto: los canales (WhatsApp, teléfono, email, oficina), la consulta y
// la oficina. Diseño: Claude Design, "Contacto 6b Revision" (issue #59).
//
// La página no hace `await` de nada: la cáscara (títulos y el formulario) se
// prerenderiza. Los datos de contacto son variables de entorno de runtime y
// la confirmación depende de `?consulta=enviada`: todo eso llega en
// `<Suspense>`.
//
// Mobile: los canales, la tarjeta del formulario y la oficina, apilados.
// Desktop: canales a la izquierda (5/11) y formulario a la derecha (6/11).
// Debajo, el equipo y la oficina.

const TITULO = "Contacto";
const DESCRIPCION =
  "Te atiende siempre una persona del equipo. Escribinos por WhatsApp, llamanos o pasá por la oficina en Mendoza.";

// Con `connection()` por lo mismo que la home: sin él la metadata se hornea en
// el build, sin `SITE_URL`, y el `og:image` queda apuntando a localhost.
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return {
    title: TITULO,
    description: DESCRIPCION,
    // La confirmación (`?consulta=enviada`) es la misma página.
    alternates: { canonical: RUTA_CONTACTO },
    openGraph: { type: "website", title: TITULO, description: DESCRIPCION, url: RUTA_CONTACTO },
  };
}

export default function ContactoPage({ searchParams }: PageProps<"/contacto">) {
  return (
    <main className="flex flex-col pb-12 lg:pb-28">
      <Encabezado activo="contacto" />

      <Contenedor className="flex flex-col gap-10 pt-10 lg:grid lg:grid-cols-11 lg:items-start lg:gap-x-20 lg:pt-22">
        <section aria-labelledby="titulo-contacto" className="flex flex-col gap-5 lg:col-span-5 lg:gap-10">
          <div className="flex flex-col gap-5 lg:gap-4.5">
            <h1
              id="titulo-contacto"
              className="text-display leading-none font-light lg:text-display-lg lg:tracking-tight"
            >
              Contacto
            </h1>
            <p className="text-body-lg text-ink-soft lg:max-w-prose lg:text-lead">
              Te atiende siempre una persona del equipo. Escribinos, llamanos o pasá por la oficina.
            </p>
          </div>
          <Suspense fallback={null}>
            <Canales />
          </Suspense>
        </section>

        <div className="bg-surface px-5 py-6 lg:col-span-6 lg:px-12 lg:py-11">
          {/* La cáscara trae el formulario: es lo que ve casi todo el mundo, y
              sin JavaScript funciona igual. */}
          <Suspense fallback={<ConsultaNueva />}>
            <Consulta searchParams={searchParams} />
          </Suspense>
        </div>
      </Contenedor>

      <Equipo />

      <Contenedor className="pt-10 lg:pt-28">
        <Suspense fallback={null}>
          <Oficina />
        </Suspense>
      </Contenedor>
    </main>
  );
}
