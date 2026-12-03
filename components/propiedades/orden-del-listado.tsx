import { aplicarFiltros } from "@/lib/actions/filtros";
import type { Currency, ListingFilters } from "@/lib/domain";
import { EN_URL, OPCIONES_ORDEN, PARAMS, searchParamsDesdeFiltros } from "@/lib/filters";
import { CamposOcultos } from "./filtros/controles";
import { MejorasDelFiltro } from "./filtros/mejoras-del-filtro";

// "Ordenar": un formulario propio al lado del título, con todos los filtros
// actuales en campos ocultos (el submit arma la URL solo con lo que manda).
// Con JavaScript se aplica al elegir; sin JavaScript, con el botón.
export function OrdenDelListado({
  filtros,
  monedaForzada,
}: {
  filtros: ListingFilters;
  monedaForzada: Currency | null;
}) {
  const ocultos = [...searchParamsDesdeFiltros(filtros).entries()].filter(
    ([nombre]) => nombre !== PARAMS.orden && nombre !== PARAMS.pagina,
  );

  return (
    <form action={aplicarFiltros} className="flex flex-col items-end gap-1">
      <MejorasDelFiltro />
      <CamposOcultos campos={ocultos} />
      <label className="flex items-center gap-2 text-small text-muted">
        <span className="hidden md:inline">Ordenar</span>
        <select
          name={PARAMS.orden}
          defaultValue={EN_URL.orden(filtros.sort ?? "reciente")}
          data-envio-automatico=""
          aria-label="Ordenar por"
          className="h-10 border border-line bg-surface px-2 text-small font-medium text-ink"
        >
          {OPCIONES_ORDEN.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
        <noscript>
          <button type="submit" className="h-10 border border-ink px-3 text-small font-medium text-ink">
            Ordenar
          </button>
        </noscript>
      </label>
      {/* La API ordena por precio sin convertir monedas: hay que fijar una o
          el orden mezcla pesos con dólares. Se avisa al lado del control. */}
      {monedaForzada === null ? null : (
        <p className="text-caption text-muted">Precios en {monedaForzada}, para poder ordenarlos.</p>
      )}
    </form>
  );
}
