import type { AttributeItem, Listing } from "@/lib/domain";
import { formatearValorDeAtributo } from "./atributos";
import { esNumeroUtil, formatearDecimal, pluralizar } from "./numeros";

// Lo que la ficha muestra resumido: la fila de cifras debajo del precio, los
// párrafos de la descripción y los chips de amenities.

export interface Destacado {
  valor: string;
  etiqueta: string;
}

function numeroDe(atributos: AttributeItem[], clave: string): { valor: number; suffix: string | null } | null {
  const atributo = atributos.find((a) => a.key === clave);
  if (atributo === undefined || !esNumeroUtil(atributo.value)) return null;
  return { valor: atributo.value, suffix: atributo.suffix };
}

// La fila de cifras de la ficha: "420 m² cubiertos · 3 dormitorios · 2 baños".
//
// Como en el resumen de la tarjeta, acá sí se nombran claves: la etiqueta de la
// API ("Superficie Cubierta") no entra en una celda de 120px, y el diseño usa
// la forma corta ("cubiertos"). Solo un conjunto conocido y en orden fijo; el
// resto está completo en "Características".
//
// Un 0 no va a la fila (al contrario que en "Características"): "0 cocheras"
// como cifra destacada se lee como un error, y el dato ya está en la lista.
export function destacadosDeLaFicha(atributos: AttributeItem[]): Destacado[] {
  const salida: Destacado[] = [];
  const superficie = (n: { valor: number; suffix: string | null }) =>
    formatearValorDeAtributo(n.valor, n.suffix ?? "m²") ?? formatearDecimal(n.valor);

  const cubierta = numeroDe(atributos, "covered_area");
  const total = numeroDe(atributos, "total_area");
  // Iguales, son una sola cifra: "42 m² cubiertos" y "42 m² totales" juntas
  // parecen dos datos distintos.
  const unaSola = cubierta !== null && total !== null && cubierta.valor === total.valor;

  if (cubierta !== null && cubierta.valor > 0) {
    salida.push({ valor: superficie(cubierta), etiqueta: unaSola ? "superficie" : "cubiertos" });
  }
  if (total !== null && total.valor > 0 && !unaSola) {
    salida.push({ valor: superficie(total), etiqueta: "totales" });
  }

  for (const [clave, singular] of [
    ["bedrooms", "dormitorio"],
    ["bathrooms", "baño"],
    ["garage_capacity", "cochera"],
  ] as const) {
    const n = numeroDe(atributos, clave);
    if (n === null || n.valor <= 0) continue;
    // "3 dormitorios" partido en dos renglones: la cifra grande y la palabra.
    const texto = pluralizar(n.valor, singular);
    const espacio = texto.indexOf(" ");
    salida.push({ valor: texto.slice(0, espacio), etiqueta: texto.slice(espacio + 1) });
  }

  const antiguedad = numeroDe(atributos, "age");
  if (antiguedad !== null) {
    salida.push({
      // Antigüedad 0 es una propiedad nueva: el mismo "a estrenar" del filtro.
      valor: antiguedad.valor === 0 ? "A estrenar" : (formatearValorDeAtributo(antiguedad.valor, antiguedad.suffix) ?? ""),
      etiqueta: "antigüedad",
    });
  }

  return salida.filter((d) => d.valor !== "");
}

// La descripción del CRM viene en texto plano, con líneas en blanco entre
// párrafos. Cada párrafo es un `<p>`; los saltos simples quedan adentro (el
// componente los respeta con `whitespace-pre-line`).
export function parrafosDeDescripcion(texto: string | null): string[] {
  if (texto === null) return [];
  return texto
    .split(/\n\s*\n/)
    .map((parrafo) => parrafo.trim())
    .filter((parrafo) => parrafo !== "");
}

// Las amenities como chips: "Pileta", "Quincho". Un booleano en `false` es
// "no tiene" y no va como chip (sí iría en una lista nombre/valor); un valor
// que no es booleano acompaña a la etiqueta ("Pileta · 8 x 4 m").
export function etiquetasDeAmenities(amenities: AttributeItem[]): string[] {
  return amenities.flatMap((amenity) => {
    if (amenity.value === false) return [];
    if (amenity.value === true) return [amenity.label];
    const valor = formatearValorDeAtributo(amenity.value, amenity.suffix);
    return valor === null ? [] : [`${amenity.label} · ${valor}`];
  });
}

// El mensaje con el que arranca la consulta (formulario y WhatsApp). Lleva el
// número de la propiedad: es lo que la inmobiliaria busca en el CRM.
export function mensajeDeConsulta(listing: Pick<Listing, "id">, titulo: string, motivo: "consulta" | "visita" = "consulta"): string {
  return motivo === "visita"
    ? `Hola, quiero coordinar una visita a ${titulo} (código ${listing.id}). ¿Qué días tienen disponibles?`
    : `Hola, me interesa ${titulo} (código ${listing.id}). ¿Sigue disponible?`;
}
