import Link from "next/link";
import { connection } from "next/server";
import { Contenedor } from "@/components/ui/contenedor";
import { BUSQUEDAS_FRECUENTES, busquedasDisponibles } from "@/lib/contenido/home";
import { getFacets } from "@/lib/data/queries";
import { urlDelListado } from "@/lib/filters";

// Atajos a búsquedas comunes. Son links con los filtros en la URL, no botones:
// funcionan sin JavaScript, se comparten y los indexa Google.
//
// Dos presentaciones del mismo contenido:
// - `chips`: debajo del hero, en mobile.
// - `links`: dentro del panel del hero, desde tablet.
//
// Por request (`connection()`): la imagen se construye sin `DATA_SOURCE`, y
// en el build facets falla. Prerenderizado, quedaría horneado sin filtrar.
export async function BusquedasFrecuentes({ variante }: { variante: "chips" | "links" }) {
  await connection();
  const facets = await getFacets();
  const busquedas = busquedasDisponibles(BUSQUEDAS_FRECUENTES, facets.ok ? facets.data : null);
  if (busquedas.length === 0) return null;

  if (variante === "links") {
    return (
      <nav aria-label="Búsquedas frecuentes" className="hidden md:block">
        <ul className="flex flex-wrap gap-x-4.5 gap-y-2 text-ui">
          {busquedas.map((busqueda) => (
            <li key={busqueda.etiqueta}>
              <Link
                href={urlDelListado(busqueda.filtros)}
                className="underline decoration-line-strong underline-offset-4 hover:text-accent hover:decoration-accent"
              >
                {busqueda.etiqueta}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <Contenedor as="nav" className="flex flex-col gap-2.5 pt-6 md:hidden">
      <h2 className="text-ui text-ink-soft">Búsquedas frecuentes</h2>
      <ul className="flex flex-wrap gap-2">
        {busquedas.map((busqueda) => (
          <li key={busqueda.etiqueta}>
            <Link
              href={urlDelListado(busqueda.filtros)}
              className="flex h-10 items-center rounded-full bg-surface px-3.5 text-ui hover:text-accent"
            >
              {busqueda.etiqueta}
            </Link>
          </li>
        ))}
      </ul>
    </Contenedor>
  );
}
