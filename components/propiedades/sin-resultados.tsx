import Link from "next/link";
import { GuardarBusqueda } from "@/components/guardados/guardar-busqueda";
import { EnlaceDeWhatsapp } from "@/components/layout/enlace-de-whatsapp";
import { BOTON } from "@/components/ui/estilos";
import { IconoWhatsapp } from "@/components/ui/iconos";
import type { Catalog, ListingFilters } from "@/lib/domain";
import { filtrosAplicados, urlDelListado } from "@/lib/filters";

// Cero resultados NO es un error: es una búsqueda que no encontró nada, y
// mostrar un cartel de error le dice al visitante que el sitio está roto
// cuando lo único que pasa es que filtró demasiado. Diseño: "Catalogo 6b",
// modo empty.
//
// Lo que hace falta es una salida: cada filtro aplicado es un botón que lo
// quita, más guardar la búsqueda y escribir por WhatsApp. El diseño muestra
// cuántas propiedades daría cada ajuste; eso exige una búsqueda extra por
// filtro contra una API con límite de 60 pedidos por minuto, así que va sin
// conteo.
export function SinResultados({
  filtros,
  catalog,
  titulo,
  url,
  resumen,
}: {
  filtros: ListingFilters;
  catalog: Catalog;
  titulo: string;
  url: string;
  resumen: string[];
}) {
  const aplicados = filtrosAplicados(filtros, catalog);

  // Sin filtros no hay nada que soltar: no hay nada publicado (o la API
  // devolvió una lista vacía). "Probá quitando filtros" ahí es imposible.
  if (aplicados.length === 0) {
    return (
      <section className="flex flex-col gap-2 border border-line bg-surface p-7">
        <h2 className="text-lead font-medium">Por el momento no hay propiedades publicadas</h2>
        <p className="text-ui text-muted">Volvé a probar en unos días, o escribinos y te ayudamos a buscar.</p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4.5 border border-line bg-surface p-5 lg:p-7">
      <div className="flex flex-col gap-1.5">
        {/* No "no hay propiedades en Capital": puede haber, solo que no con
            todos los filtros juntos. */}
        <h2 className="text-lead font-medium">Ninguna propiedad coincide con todos estos filtros</h2>
        <p className="text-ui text-muted">Soltá un filtro con un clic y te mostramos lo que hay:</p>
      </div>
      <ul className="flex flex-wrap gap-2.5">
        {aplicados.map((aplicado) => (
          <li key={`${aplicado.param}-${aplicado.valor}`}>
            <Link
              href={urlDelListado(aplicado.filtrosSin)}
              className="flex h-11 items-center border border-line bg-surface px-4 text-small font-medium hover:border-ink"
            >
              Sin “{aplicado.valor}”
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2.5 pt-1">
        <GuardarBusqueda id="guardar-busqueda-vacia" url={url} titulo={titulo} resumen={resumen} variante="principal" />
        <EnlaceDeWhatsapp
          mensaje={`Hola, busco: ${titulo}. ¿Tienen algo así?`}
          className={`${BOTON.contorno} gap-2 font-medium`}
        >
          <IconoWhatsapp className="size-4.5" />
          Escribinos por WhatsApp
        </EnlaceDeWhatsapp>
      </div>
    </section>
  );
}
