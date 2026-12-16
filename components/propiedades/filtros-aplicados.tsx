import Link from "next/link";
import { IconoCerrar } from "@/components/ui/iconos";
import type { Catalog, ListingFilters } from "@/lib/domain";
import { PARAMS, filtrosAplicados, urlDelListado } from "@/lib/filters";

// Qué se está filtrando, con un chip para quitar cada cosa y "Limpiar todo".
// Diseño: la fila de chips de "Catalogo 6b" Desktop.
//
// Es lo que hace usable la lista vacía: "no encontramos propiedades" sin decir
// qué se buscó obliga al visitante a leer la URL para entender qué soltar. Y
// sirve igual con resultados, como resumen de lo aplicado.
//
// Cada chip es un link armado con `urlDelListado` sobre los filtros SIN ese
// valor: la misma traducción que lee la URL es la que la escribe, así que
// quitar un filtro no puede producir una URL que el parseo no entienda.

// Estos se entienden solos ("Venta", "Casa", "Godoy Cruz"). Los números no:
// "3" o "USD 250.000" necesitan decir de qué son.
const SOLO_VALOR = new Set<string>([
  PARAMS.operacion,
  PARAMS.tipo,
  PARAMS.provincia,
  PARAMS.departamento,
  PARAMS.zona,
  PARAMS.amenities,
  PARAMS.moneda,
  PARAMS.area,
]);

export function FiltrosAplicados({
  filtros,
  catalog,
  className = "",
  enUnaLinea = false,
}: {
  filtros: ListingFilters;
  catalog: Catalog;
  className?: string;
  // Una sola fila con scroll horizontal (mobile), en vez de partirse.
  enUnaLinea?: boolean;
}) {
  const aplicados = filtrosAplicados(filtros, catalog);
  if (aplicados.length === 0) return null;

  return (
    <nav aria-label="Filtros aplicados" className={className}>
      <ul className={`flex items-center gap-2 ${enUnaLinea ? "" : "flex-wrap"}`}>
        {aplicados.map((aplicado) => (
          <li key={`${aplicado.param}-${aplicado.valor}`} className="flex-none">
            <Link
              href={urlDelListado(aplicado.filtrosSin)}
              // El texto visible es corto; el nombre accesible dice qué hace.
              aria-label={`Quitar el filtro ${aplicado.etiqueta}: ${aplicado.valor}`}
              // Sobre la franja blanca de desktop el chip es piedra; sobre el
              // fondo piedra de mobile, blanco.
              className={`flex h-8 items-center gap-1.5 pr-1.5 pl-3 text-small font-medium hover:text-accent ${
                enUnaLinea ? "bg-surface" : "bg-canvas"
              }`}
            >
              {SOLO_VALOR.has(aplicado.param) ? aplicado.valor : `${aplicado.etiqueta}: ${aplicado.valor}`}
              <span className="flex size-6 items-center justify-center text-muted">
                <IconoCerrar className="size-3.5" />
              </span>
            </Link>
          </li>
        ))}
        <li className="flex-none">
          {/* Se conserva el orden: no es un filtro, no reduce resultados, y
              resetearlo de prepo cambia la lista por algo que nadie pidió. */}
          <Link
            href={urlDelListado({ sort: filtros.sort })}
            className="px-2 py-1.5 text-small font-medium underline hover:text-accent"
          >
            Limpiar todo
          </Link>
        </li>
      </ul>
    </nav>
  );
}
