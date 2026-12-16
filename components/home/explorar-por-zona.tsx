import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Contenedor, TituloDeSeccion } from "@/components/ui/contenedor";
import { IconoFlecha } from "@/components/ui/iconos";
import { getDepartmentHighlights } from "@/lib/data/queries";
import { urlDelListado } from "@/lib/filters";
import { pluralizar } from "@/lib/format";

// Los departamentos con más publicaciones, con foto y conteo. Todo sale de
// GET /public/departments/highlights (API #82): cuáles, en qué orden, la
// etiqueta, el conteo y la foto (la portada de la venta más cara del
// departamento). Si mañana Maipú tiene más que Las Heras, cambia solo.
//
// Ese endpoint se cachea por horas y la API no lo invalida al publicar, así
// que el conteo puede ir unas horas atrás del listado: decidido así, es una
// vitrina. Por eso NO se cruza con facets.
//
// Sin datos no hay bloque: seis links que pueden dar una lista vacía no son
// un atajo. Un departamento sin foto va con el fondo `stone`.
const CANTIDAD = 6;

export async function ExplorarPorZona() {
  await connection();
  const resultado = await getDepartmentHighlights(CANTIDAD);
  if (!resultado.ok) return null;
  const departamentos = resultado.data.filter((departamento) => departamento.count > 0).slice(0, CANTIDAD);
  if (departamentos.length === 0) return null;

  return (
    <section aria-labelledby="explorar-por-zona" className="pt-14 lg:pt-28">
      <Contenedor className="flex flex-col gap-5 lg:gap-10">
        <TituloDeSeccion id="explorar-por-zona">Explorar por zona</TituloDeSeccion>
        <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-6">
          {departamentos.map((departamento) => {
            // `url` y no `thumbnailUrl`: la miniatura mide 400x300 y la
            // tarjeta llega a ~420px de ancho en desktop.
            const foto = departamento.cover?.url;
            return (
              <li key={departamento.value}>
                <Link
                  href={urlDelListado({
                    province: departamento.province,
                    department: [departamento.value],
                  })}
                  className="group flex h-full flex-col bg-surface"
                >
                  <div className="relative aspect-4/3 overflow-hidden bg-stone lg:aspect-16/10">
                    {foto === undefined ? null : (
                      <Image
                        src={foto}
                        alt=""
                        fill
                        sizes="(min-width: 735px) 33vw, 50vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-103"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-3.5 lg:px-5.5 lg:py-5">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-body-lg font-medium group-hover:text-accent lg:text-title lg:font-normal">
                        {departamento.label}
                      </span>
                      <span className="text-small text-muted tabular-nums lg:text-ui">
                        {pluralizar(departamento.count, "propiedad", "propiedades")}
                      </span>
                    </div>
                    <IconoFlecha className="hidden size-5.5 shrink-0 lg:block" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Contenedor>
    </section>
  );
}
