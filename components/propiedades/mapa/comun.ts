// Lo que comparten el mapa del catálogo y el de la ficha.

// MapLibre + OpenFreeMap (decisión del issue #56): sin API key ni cuenta.
export const ESTILO_DEL_MAPA = "https://tiles.openfreemap.org/styles/positron";

// Los colores del mapa salen de los tokens: MapLibre pinta en un canvas y no
// lee clases de Tailwind, así que se leen las variables CSS.
export function token(nombre: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

// Un círculo de `metros` alrededor de un punto, como polígono (MapLibre no
// tiene círculos geográficos nativos).
export function circulo(lng: number, lat: number, metros: number): [number, number][] {
  const pasos = 48;
  const dLat = metros / 111_320;
  const dLng = metros / (111_320 * Math.cos((lat * Math.PI) / 180));
  return Array.from({ length: pasos + 1 }, (_, i) => {
    const a = (i / pasos) * 2 * Math.PI;
    return [lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)];
  });
}
