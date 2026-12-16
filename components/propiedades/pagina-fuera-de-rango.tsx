import Link from "next/link";
import { BOTON } from "@/components/ui/estilos";
import type { ListingFilters } from "@/lib/domain";
import { urlDelListado } from "@/lib/filters";

// La búsqueda tiene resultados, pero no en la página pedida: `?pagina=99`, o
// un link viejo a una página que existía cuando había más publicadas.
//
// No es lo mismo que no encontrar nada, y "no hay propiedades" acá sería
// falso: hay, están en la página 1.
export function PaginaFueraDeRango({
  filtros,
  totalPages,
}: {
  filtros: ListingFilters;
  totalPages: number;
}) {
  return (
    <section className="flex flex-col items-start gap-3 border border-line bg-surface p-5 lg:p-7">
      <h2 className="text-lead font-medium">Esa página no existe</h2>
      <p className="text-ui text-muted">
        {totalPages === 1
          ? "Esta búsqueda tiene una sola página de resultados."
          : `Esta búsqueda tiene ${totalPages} páginas de resultados.`}
      </p>
      <Link href={urlDelListado(filtros, 1)} className={BOTON.contorno}>
        Ver desde el principio
      </Link>
    </section>
  );
}
