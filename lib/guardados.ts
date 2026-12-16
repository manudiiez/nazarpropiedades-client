// Favoritos y búsquedas guardadas: viven en el navegador del visitante
// (localStorage), sin cuenta y sin API. Decisión del issue #56: se guardan
// para reutilizarlos, no hay alertas ni nada que salga del dispositivo.
//
// Acá está solo la parte pura —leer, validar y modificar las listas— para
// poder testearla. El acceso a `localStorage` y la sincronización entre
// componentes están en `components/guardados/almacen.ts`.
//
// Lo que se lee de localStorage lo pudo haber escrito una versión vieja del
// sitio, una extensión o el visitante a mano: se valida todo y lo que no tiene
// la forma esperada se descarta en silencio, nunca rompe la página.

export const CLAVE_FAVORITOS = "nazar:favoritos";
export const CLAVE_BUSQUEDAS = "nazar:busquedas";

// Topes: localStorage tiene ~5 MB, y una lista de 500 favoritos no es una
// lista de favoritos.
export const MAX_FAVORITOS = 50;
export const MAX_BUSQUEDAS = 20;

// ── Favoritos: ids de propiedades, el más reciente primero ─────────────────

export function leerFavoritos(crudo: string | null): number[] {
  const valor = parsear(crudo);
  if (!Array.isArray(valor)) return [];
  const ids = valor.filter((id): id is number => Number.isInteger(id) && id > 0);
  return [...new Set(ids)].slice(0, MAX_FAVORITOS);
}

export function alternarFavorito(favoritos: readonly number[], id: number): number[] {
  return favoritos.includes(id)
    ? favoritos.filter((actual) => actual !== id)
    : [id, ...favoritos].slice(0, MAX_FAVORITOS);
}

// ── Búsquedas guardadas ─────────────────────────────────────────────────────

export interface BusquedaGuardada {
  // La URL del listado, relativa: `/propiedades?operacion=venta&...`. Es la
  // misma URL canónica que produce el filtro, así que guardar dos veces la
  // misma búsqueda no la duplica.
  url: string;
  // El título legible ("Casa en venta en Godoy Cruz").
  titulo: string;
  // Los filtros aplicados, para mostrar debajo del título.
  resumen: string[];
  // ISO 8601.
  guardadaEl: string;
}

const RUTA_DEL_LISTADO = "/propiedades";

// Solo URLs del listado: una búsqueda guardada se abre con un clic, y un valor
// manipulado en localStorage no puede convertirse en un link a otro sitio.
export function esUrlDeListado(url: string): boolean {
  return url === RUTA_DEL_LISTADO || url.startsWith(`${RUTA_DEL_LISTADO}?`);
}

export function leerBusquedas(crudo: string | null): BusquedaGuardada[] {
  const valor = parsear(crudo);
  if (!Array.isArray(valor)) return [];
  return valor
    .filter((b): b is BusquedaGuardada => {
      if (typeof b !== "object" || b === null) return false;
      const { url, titulo, resumen, guardadaEl } = b as Record<string, unknown>;
      return (
        typeof url === "string" &&
        esUrlDeListado(url) &&
        typeof titulo === "string" &&
        Array.isArray(resumen) &&
        resumen.every((r) => typeof r === "string") &&
        typeof guardadaEl === "string"
      );
    })
    .slice(0, MAX_BUSQUEDAS);
}

// Guardar la misma URL otra vez la sube al principio en vez de duplicarla.
export function guardarBusqueda(
  busquedas: readonly BusquedaGuardada[],
  nueva: BusquedaGuardada,
): BusquedaGuardada[] {
  if (!esUrlDeListado(nueva.url)) return [...busquedas];
  return [nueva, ...busquedas.filter((b) => b.url !== nueva.url)].slice(0, MAX_BUSQUEDAS);
}

export function quitarBusqueda(busquedas: readonly BusquedaGuardada[], url: string): BusquedaGuardada[] {
  return busquedas.filter((b) => b.url !== url);
}

function parsear(crudo: string | null): unknown {
  if (crudo === null) return null;
  try {
    return JSON.parse(crudo);
  } catch {
    return null;
  }
}
