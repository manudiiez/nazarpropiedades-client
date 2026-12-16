import type { Metadata } from "next";
import { connection } from "next/server";
import { Equipo } from "@/components/equipo";
import { HeroDePropietarios } from "@/components/propietarios/hero";
import { HablarDirecto, Pasos, Testimonio, Valores } from "@/components/propietarios/secciones";
import { RUTA_PROPIETARIOS } from "@/lib/forms/propietarios";

// /propietarios: para quien quiere vender, alquilar o tasar su propiedad.
// Diseño: Claude Design, "Propietarios 6b Revision" (issue #58).
//
// La página no hace `await` de nada: la cáscara (hero, textos, el formulario)
// se prerenderiza, y lo que depende del request —la confirmación del pedido
// por `?consulta=enviada` y los tipos de propiedad del catálogo— va en un
// `<Suspense>` dentro del hero.
//
// El pedido usa el endpoint de consultas con la fuente
// `trabajar_con_mi_propiedad` (ver lib/forms/propietarios.ts).

const TITULO = "Vendé o alquilá tu propiedad";
const DESCRIPCION =
  "Un corredor te acompaña de principio a fin y filtra a cada comprador e inquilino. Dejanos tus datos y te escribimos por WhatsApp en el día.";

// Con `connection()` por lo mismo que la home: sin él la metadata se hornea en
// el build, sin `SITE_URL`, y el `og:image` queda apuntando a localhost.
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return {
    title: TITULO,
    description: DESCRIPCION,
    // La confirmación (`?consulta=enviada`) es la misma página.
    alternates: { canonical: RUTA_PROPIETARIOS },
    openGraph: { type: "website", title: TITULO, description: DESCRIPCION, url: RUTA_PROPIETARIOS },
  };
}

export default function PropietariosPage({ searchParams }: PageProps<"/propietarios">) {
  return (
    <main className="flex flex-col">
      <HeroDePropietarios searchParams={searchParams} />
      <Valores />
      <Pasos />
      <Testimonio />
      <Equipo />
      <HablarDirecto />
    </main>
  );
}
