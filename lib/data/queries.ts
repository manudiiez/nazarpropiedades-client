import type {
  Catalog,
  Facets,
  Inquiry,
  Listing,
  ListingFilters,
  ListingSummary,
  MapPoint,
  NewInquiry,
  Page,
  PageRequest,
} from "@/lib/domain";
import { DEFAULT_PAGE_SIZE } from "@/lib/domain";
import { catalogsRepository, inquiriesRepository, listingsRepository } from "./index";
import type { ContextoPedido } from "./inquiries-repository";
import { attempt, attemptOr, type DataResult } from "./failures";
import { MappingError } from "./http/parse";
import { validateFilters } from "./validate-filters";
import { validateInquiry } from "./validate-inquiry";

// La capa que consume la UI. Ninguna de estas funciones lanza: todas devuelven
// DataResult, así que un server component no puede reventar la página por un
// problema de datos.
//
// Las que devuelven `attemptOr` son secciones accesorias: si fallan, la página
// se muestra igual sin ellas. La falla se loguea de todos modos — silencio en
// la UI no es silencio en el log.

export async function searchListings(
  filters: ListingFilters = {},
  page: PageRequest = { page: 1, limit: DEFAULT_PAGE_SIZE },
): Promise<DataResult<Page<ListingSummary>>> {
  return attempt("searchListings", async () => {
    // Se validan los valores del catálogo antes de salir a la red: la API
    // antes ignoraba en silencio las amenities que no conocía, devolviendo
    // resultados sin filtrar. Mejor fallar acá que mostrar datos equivocados.
    const catalog = await catalogsRepository().getCatalog();
    validateFilters(filters, catalog);
    return listingsRepository().search(filters, page);
  });
}

// `null` cuando no existe: es un resultado esperado, no una falla. La página
// decide si llama a notFound().
export async function getListing(id: number): Promise<DataResult<Listing | null>> {
  if (!Number.isInteger(id) || id <= 0) return { ok: true, data: null };
  return attempt(`getListing(${id})`, () => listingsRepository().getById(id));
}

export async function getLatestListings(): Promise<ListingSummary[]> {
  return attemptOr("getLatestListings", [], () => listingsRepository().getLatest());
}

// Hoy la API no tiene destacados curados: se usan las más recientes. Cuando
// exista el endpoint, cambia solo esta función.
export async function getFeaturedListings(): Promise<ListingSummary[]> {
  return getLatestListings();
}

export async function getRelatedListings(id: number): Promise<ListingSummary[]> {
  return attemptOr(`getRelatedListings(${id})`, [], () => listingsRepository().getRelated(id));
}

export async function getListingsByIds(ids: number[]): Promise<ListingSummary[]> {
  const validos = ids.filter((id) => Number.isInteger(id) && id > 0);
  if (validos.length === 0) return [];
  return attemptOr("getListingsByIds", [], () => listingsRepository().getByIds(validos));
}

// Los puntos del mapa de la búsqueda. DataResult y no `attemptOr`: el mapa
// tiene que poder decir "no pudimos cargarlo", que no es lo mismo que "ninguna
// de estas propiedades muestra su ubicación".
export async function getMapPoints(filters: ListingFilters = {}): Promise<DataResult<MapPoint[]>> {
  return attempt("getMapPoints", async () => {
    const catalog = await catalogsRepository().getCatalog();
    validateFilters(filters, catalog);
    return listingsRepository().getMapPoints(filters);
  });
}

// El punto que la ficha puede dibujar en el mapa, o `null` si no corresponde.
//
// El detalle trae la coordenada REAL aunque el propietario haya pedido mostrar
// solo el área (`mode` distinto de `exact`), y esa no se publica nunca. La
// desplazada la calcula la API para el mapa del catálogo, así que se le pide
// ahí: un rectángulo alrededor del punto real —que queda en el server— con
// margen para el desplazamiento, y de lo que vuelve se toma esta propiedad.
// Si no aparece, la ficha muestra la zona sin mapa: nunca se cae al punto real.
//
// Sección accesoria (`attemptOr`): sin mapa la ficha se muestra igual.
const EXACTO = "exact";
const METROS_POR_GRADO = 111_320;

export async function getUbicacionPublicada(listing: Listing): Promise<MapPoint | null> {
  const { map } = listing;
  if (!map.showMap || map.latitude === null || map.longitude === null) return null;

  if (map.mode === EXACTO) {
    return {
      id: listing.id,
      latitude: map.latitude,
      longitude: map.longitude,
      precision: "exact",
      range: null,
      price: listing.price,
      propertyType: listing.propertyType,
      condition: listing.condition,
    };
  }

  // El doble del radio: el desplazamiento cae dentro de `range` metros.
  const margen = Math.max(map.range ?? 0, 250) * 2;
  const dLat = margen / METROS_POR_GRADO;
  const dLng = margen / (METROS_POR_GRADO * Math.cos((map.latitude * Math.PI) / 180));
  const area = {
    latMin: map.latitude - dLat,
    latMax: map.latitude + dLat,
    lngMin: map.longitude - dLng,
    lngMax: map.longitude + dLng,
  };

  return attemptOr<MapPoint | null>(`getUbicacionPublicada(${listing.id})`, null, async () => {
    const puntos = await listingsRepository().getMapPoints({ area, condition: [listing.condition] });
    const punto = puntos.find((p) => p.id === listing.id);
    // Un punto "exacto" acá contradiría el `mode` del detalle: ante la duda,
    // no se publica.
    if (punto === undefined || punto.precision !== "approx") return null;
    // Y uno "aproximado" que es el punto real es una API que no desplazó
    // (una versión vieja, un bug): tampoco se publica.
    if (punto.latitude === map.latitude && punto.longitude === map.longitude) {
      console.warn(`[ubicacion] la API devolvió sin desplazar el punto aproximado de ${listing.id}; no se publica.`);
      return null;
    }
    return punto;
  });
}

export async function getCatalog(): Promise<DataResult<Catalog>> {
  return attempt("getCatalog", async () => {
    const catalog = await catalogsRepository().getCatalog();
    // Un catálogo sin provincias no permite armar el filtro de ubicación. Acá
    // sí, vacío ES un problema: no es "no hay resultados", es "no podemos
    // mostrar las opciones de búsqueda".
    if ((catalog.provinces ?? []).length === 0) {
      throw new MappingError("catalogs.provinces", "al menos una provincia", catalog.provinces);
    }
    return catalog;
  });
}

export async function getFacets(): Promise<DataResult<Facets>> {
  return attempt("getFacets", () => catalogsRepository().getFacets());
}

// El formulario necesita saber por qué falló para marcar el campo, así que
// devuelve DataResult y el llamador decide.
export async function createInquiry(
  input: NewInquiry,
  contexto?: ContextoPedido,
): Promise<DataResult<Inquiry>> {
  return attempt("createInquiry", () => {
    // Antes de la red: la API acepta campos vacíos y devuelve 201, así que si
    // no se valida acá el CRM recibe consultas en blanco.
    validateInquiry(input);
    return inquiriesRepository().create(input, contexto);
  });
}
