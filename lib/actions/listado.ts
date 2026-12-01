"use server";

import { getCatalog, getFacets, getListingsByIds, searchListings } from "@/lib/data/queries";
import { DEFAULT_PAGE_SIZE, type ListingSummary } from "@/lib/domain";
import { conMonedaParaOrden, filtrosDesdeSearchParams, monedasConPublicaciones } from "@/lib/filters";
import { MAX_FAVORITOS } from "@/lib/guardados";

// Lecturas que pide el navegador después de cargar la página: la página
// siguiente de "Cargar más" y las propiedades de favoritos.
//
// Son Server Actions y no route handlers porque ningún pedido sale del browser
// hacia la API (ver CLAUDE.md): el navegador le pide a Next, Next lee con el
// caché de los repositorios, que es lo que protege del rate limit.
//
// TODO lo que llega es del visitante y se valida: la query pasa por el mismo
// parseo que la URL (lo inválido se ignora) y la página y los ids se acotan.

export type ResultadoDePagina =
  | { ok: true; items: ListingSummary[]; total: number; totalPages: number }
  | { ok: false; mensaje: string };

// La página `pagina` de la búsqueda descripta por `query` (la query string del
// listado, sin `?`). El tamaño de página es el mismo de siempre: no viaja.
export async function cargarPagina(query: string, pagina: number): Promise<ResultadoDePagina> {
  if (!Number.isInteger(pagina) || pagina < 2 || pagina > 1000) {
    return { ok: false, mensaje: "Página inválida." };
  }

  const [catalogo, facets] = await Promise.all([getCatalog(), getFacets()]);
  const { filtros } = filtrosDesdeSearchParams(
    new URLSearchParams(query.slice(0, 2000)),
    catalogo.ok ? catalogo.data : {},
  );
  // La misma moneda forzada que usó la página: si no, la página 2 de un orden
  // por precio mezclaría monedas que la 1 no mezclaba.
  const { filtros: conMoneda } = conMonedaParaOrden(
    filtros,
    monedasConPublicaciones(facets.ok ? facets.data.priceRange : undefined),
  );

  const resultado = await searchListings(conMoneda, { page: pagina, limit: DEFAULT_PAGE_SIZE });
  if (!resultado.ok) return { ok: false, mensaje: resultado.failure.message };
  const { items, total, totalPages } = resultado.data;
  return { ok: true, items, total, totalPages };
}

// Las propiedades guardadas como favoritas, en el orden en que se guardaron.
// Las que ya no están publicadas no vuelven de la API y desaparecen del panel.
export async function propiedadesFavoritas(ids: number[]): Promise<ListingSummary[]> {
  if (!Array.isArray(ids)) return [];
  const validos = ids
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, MAX_FAVORITOS);
  if (validos.length === 0) return [];

  const propiedades = await getListingsByIds(validos);
  const porId = new Map(propiedades.map((p) => [p.id, p]));
  return validos.map((id) => porId.get(id)).filter((p): p is ListingSummary => p !== undefined);
}
