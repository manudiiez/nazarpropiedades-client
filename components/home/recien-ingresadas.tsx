import Link from "next/link";
import { connection } from "next/server";
import { TarjetaDePropiedad } from "@/components/propiedades/tarjeta-de-propiedad";
import { Contenedor, TituloDeSeccion } from "@/components/ui/contenedor";
import { LINK } from "@/components/ui/estilos";
import { getFacets, getLatestListings } from "@/lib/data/queries";
import { urlDelListado } from "@/lib/filters";
import { formatearEntero } from "@/lib/format";

// Las últimas publicadas. Carrusel horizontal en mobile (se ve que hay más
// a la derecha), grilla de 2 en tablet y de 4 en desktop (dos filas).
//
// `getLatestListings` y no `getFeaturedListings`: el bloque se llama "Recién
// ingresadas", y eso es exactamente lo que trae. Si mañana hay destacadas
// curadas, son otro bloque con otro título.
//
// Usa `attemptOr`: una falla devuelve [] y el bloque no se dibuja. Un cartel
// de error en la home es peor que la ausencia.
const CANTIDAD = 8;

export async function RecienIngresadas() {
  await connection();
  const [propiedades, facets] = await Promise.all([getLatestListings(), getFacets()]);
  if (propiedades.length === 0) return null;

  // "Ver las 127" con el total de facets; si falló (o es una sola, y "Ver
  // las 1" no se dice), sin número.
  const total = facets.ok && facets.data.total > 1 ? formatearEntero(facets.data.total) : null;

  return (
    <section aria-labelledby="recien-ingresadas" className="pt-12 lg:pt-26">
      <Contenedor className="flex flex-col gap-5 lg:gap-10">
        <div className="flex items-baseline justify-between gap-4">
          <TituloDeSeccion id="recien-ingresadas">Recién ingresadas</TituloDeSeccion>
          <Link href={urlDelListado({})} className={`shrink-0 text-ui lg:text-body lg:tracking-wide ${LINK}`}>
            {total === null ? "Ver todas" : `Ver las ${total}`}
            <span className="hidden lg:inline">{total === null ? " las propiedades" : " propiedades"}</span>
          </Link>
        </div>

        <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 lg:grid-cols-4">
          {propiedades.slice(0, CANTIDAD).map((propiedad) => (
            <li key={propiedad.id} className="w-71.5 flex-none snap-start md:w-auto">
              <TarjetaDePropiedad listing={propiedad} />
            </li>
          ))}
        </ul>
      </Contenedor>
    </section>
  );
}
