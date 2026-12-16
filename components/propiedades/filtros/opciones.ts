import type { Catalog, Condition, Currency, Facets, ListingFilters } from "@/lib/domain";
import { EN_URL, OPCIONES_AMBIENTES } from "@/lib/filters";
import { formatearEntero, prefijoDeMoneda } from "@/lib/format";

// Las opciones de cada control del filtro, armadas con lo que hay publicado.
//
// Salen de FACETS, no del catálogo (decisión del issue #32): facets es la
// verdad sobre lo que hay publicado, trae los `count`, y una zona que el CRM
// cargó con un slug que la API no tiene en su lista aparece en facets pero
// nunca en catalogs. El catálogo queda como respaldo cuando facets falla: es
// mejor un filtro sin conteos que ningún filtro. Las amenities no vienen en
// facets: ahí el catálogo es la única fuente.
//
// Una opción con `count: 0` se muestra deshabilitada CON su conteo; si venía
// elegida en la URL no se deshabilita, para poder destildar el filtro que dejó
// la lista en cero.

export interface Opcion {
  valor: string;
  etiqueta: string;
  // `null` cuando no se sabe (facets caído): no se muestra "(0)", que sería una
  // afirmación falsa.
  count: number | null;
}

type Entrada = { value: string; label: string; count?: number };

function aOpciones(entradas: readonly Entrada[] | undefined): Opcion[] {
  return (entradas ?? []).map((e) => ({ valor: e.value, etiqueta: e.label, count: e.count ?? null }));
}

export function deshabilitada(opcion: Opcion, elegidas: ReadonlySet<string>): boolean {
  return opcion.count === 0 && !elegidas.has(opcion.valor);
}

// Venta y alquiler siempre (esconder "Alquiler" hace parecer que la
// inmobiliaria no alquila); el resto de las operaciones, solo si tienen
// publicaciones o están elegidas.
const SIEMPRE: readonly Condition[] = ["sale", "rent"];
const rango = (valor: string) => {
  const i = SIEMPRE.indexOf(valor as Condition);
  return i === -1 ? SIEMPRE.length : i;
};
const ETIQUETA_CORTA: Partial<Record<Condition, string>> = { sale: "Venta", rent: "Alquiler" };

// Todas las operaciones que se ofrecen, separadas en las de la barra (venta,
// alquiler y la elegida si es otra: el diseño tiene lugar para dos) y las
// demás, que van en el panel. Son el mismo grupo de radios (mismo `name`, mismo
// formulario): elegir una en el panel desmarca la de la barra.
export function opcionesDeOperacion(
  facets: Facets | null,
  catalog: Catalog,
  filtros: ListingFilters,
): { principales: Opcion[]; otras: Opcion[] } {
  const entradas: readonly Entrada[] = facets?.conditions ?? catalog.conditions ?? [];
  const elegidas = new Set<string>(filtros.condition ?? []);
  const ofrecidas = entradas
    .filter((e) => SIEMPRE.includes(e.value as Condition) || elegidas.has(e.value) || (e.count ?? 0) > 0)
    // Venta y alquiler primero; después las demás, en el orden de la API.
    .toSorted((a, b) => rango(a.value) - rango(b.value));
  const aOpcion = (e: Entrada): Opcion => ({
    valor: EN_URL.operacion(e.value as Condition),
    etiqueta: ETIQUETA_CORTA[e.value as Condition] ?? e.label,
    count: e.count ?? null,
  });
  const enLaBarra = (e: Entrada) => SIEMPRE.includes(e.value as Condition) || elegidas.has(e.value);
  return {
    principales: ofrecidas.filter(enLaBarra).map(aOpcion),
    otras: ofrecidas.filter((e) => !enLaBarra(e)).map(aOpcion),
  };
}

export function opcionesDeTipo(facets: Facets | null, catalog: Catalog): Opcion[] {
  return aOpciones(facets?.propertyTypes ?? catalog.propertyTypes);
}

// Los departamentos de todas las provincias con publicaciones (hoy, Mendoza),
// y por cada departamento elegido, sus zonas: 215 zonas juntas no son un
// filtro. Sin JavaScript las zonas aparecen después de aplicar el
// departamento, que es el mismo ida y vuelta del formulario.
export interface OpcionDeDepartamento extends Opcion {
  provincia: string;
  zonas: Opcion[];
}

export function opcionesDeDepartamento(facets: Facets | null, catalog: Catalog): OpcionDeDepartamento[] {
  const provincias = facets?.provinces ?? catalog.provinces ?? [];
  return provincias.flatMap((provincia) =>
    provincia.departments.map((departamento) => ({
      valor: departamento.value,
      etiqueta: departamento.label,
      count: (departamento as Entrada).count ?? null,
      provincia: provincia.value,
      zonas: aOpciones(departamento.zones),
    })),
  );
}

// Solo las monedas con publicaciones: `priceRange` no trae las vacías. Sin
// facets se ofrecen las dos.
export function monedasDisponibles(facets: Facets | null): Currency[] {
  if (facets === null) return ["USD", "ARS"];
  return (["USD", "ARS"] as const).filter((m) => facets.priceRange[m] !== undefined);
}

export function rangoPublicado(facets: Facets | null, moneda: Currency): string | null {
  const rango = facets?.priceRange[moneda];
  if (rango === undefined) return null;
  return `${prefijoDeMoneda(moneda)} ${formatearEntero(rango.min)} a ${formatearEntero(rango.max)}`;
}

// ── Lo que dice cada botón de la barra ("Tipo: Casa") ─────────────────────

export function resumenDeSeleccion(opciones: readonly Opcion[], elegidas: readonly string[], todas: string, plural: string): string {
  if (elegidas.length === 0) return todas;
  if (elegidas.length === 1) return opciones.find((o) => o.valor === elegidas[0])?.etiqueta ?? elegidas[0];
  return `${elegidas.length} ${plural}`;
}

export function resumenDePrecio(filtros: ListingFilters): string {
  const { priceMin, priceMax, currency } = filtros;
  const monto = (n: number) =>
    currency === undefined ? formatearEntero(n) : `${prefijoDeMoneda(currency)} ${formatearEntero(n)}`;
  if (priceMin !== undefined && priceMax !== undefined) return `${monto(priceMin)} a ${monto(priceMax)}`;
  if (priceMax !== undefined) return `hasta ${monto(priceMax)}`;
  if (priceMin !== undefined) return `desde ${monto(priceMin)}`;
  return currency === undefined ? "Cualquiera" : prefijoDeMoneda(currency).trim();
}

export function resumenDeDormitorios(filtros: ListingFilters): string {
  const elegidos = (filtros.bedrooms ?? []).map(EN_URL.ambientes);
  return resumenDeSeleccion(OPCIONES_AMBIENTES.map((o) => ({ ...o, count: null })), elegidos, "Todos", "opciones");
}

// Cuántos filtros hay aplicados dentro de "Más filtros": el número del botón.
// En mobile el panel tiene TODO, así que cuenta todo menos la operación y el
// texto, que están a la vista.
export function filtrosEnElPanel(filtros: ListingFilters, todo: boolean): number {
  const extras = [
    filtros.bathrooms?.length,
    filtros.garageCapacity?.length,
    filtros.age?.length,
    filtros.amenities?.length,
    filtros.features?.length,
    filtros.gatedCommunity === undefined ? 0 : 1,
    filtros.totalAreaMin === undefined && filtros.totalAreaMax === undefined ? 0 : 1,
    filtros.coveredAreaMin === undefined && filtros.coveredAreaMax === undefined ? 0 : 1,
    filtros.expensesMax === undefined ? 0 : 1,
  ];
  const principales = todo
    ? [
        filtros.propertyType?.length,
        filtros.department?.length,
        filtros.zone?.length,
        filtros.bedrooms?.length,
        filtros.priceMin === undefined && filtros.priceMax === undefined ? 0 : 1,
      ]
    : [];
  return [...extras, ...principales].reduce<number>((total, n) => total + (n ?? 0), 0);
}
