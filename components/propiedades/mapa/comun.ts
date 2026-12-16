// Lo que comparten el mapa del catálogo y el de la ficha.

// MapLibre + OpenFreeMap (decisión del issue #56): sin API key ni cuenta.
export const ESTILO_DEL_MAPA = "https://tiles.openfreemap.org/styles/positron";

// Los colores del mapa salen de los tokens: MapLibre pinta en un canvas y no
// lee clases de Tailwind, así que se leen las variables CSS.
export function token(nombre: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}
