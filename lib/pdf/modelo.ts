import type { Contacto } from "@/lib/config";
import { lineaDeCorredor, rotuloDeCorredores, whatsappLegible } from "@/lib/contacto";
import type { Listing } from "@/lib/domain";
import {
  agruparPorSeccion,
  destacadosDeLaFicha,
  etiquetaDeSeccion,
  etiquetasDeAmenities,
  formatearAtributos,
  formatearExpensas,
  parrafosDeDescripcion,
  partesDelPrecio,
  slugDePropiedad,
  textoDeUbicacion,
  tituloDePropiedad,
  urlDePropiedad,
  urlDePropiedadPorId,
  type Destacado,
} from "@/lib/format";

// Todo lo que el PDF de la ficha muestra, ya formateado. Es una función pura
// sobre la propiedad para poder testearla sin generar un PDF: el documento
// (`documento.tsx`) solo dibuja, y no decide nada.
//
// Las reglas son las de la ficha, con los mismos formateadores: un PDF que
// muestre "Piscina: True" o un alquiler sin "por mes" es el mismo error que en
// la página, y en un papel que circula sin poder corregirse.

export interface Fila {
  etiqueta: string;
  valor: string;
}

export interface GrupoDeFilas {
  titulo: string;
  filas: Fila[];
}

export interface ModeloDelPdf {
  id: number;
  titulo: string;
  operacion: string;
  tipo: string;
  precio: string;
  periodo: string | null;
  expensas: string | null;
  // Dirección exacta solo con mapa publicado (`showMap` y coordenadas), como
  // la ficha. Sin eso, la zona en texto.
  ubicacion: string;
  destacados: Destacado[];
  parrafos: string[];
  caracteristicas: GrupoDeFilas[];
  amenities: string[];
  cercaDe: Fila[];
  // URL absoluta de la ficha para el QR y el pie. `null` sin `SITE_URL`: el
  // PDF sale sin QR antes que con un link que no lleva a ningún lado.
  urlDeLaFicha: string | null;
  // El link que se imprime: `sitio/propiedad/{id}`, sin protocolo ni slug.
  // La URL entera no entraba en el recuadro (es una sola "palabra" sin
  // espacios y react-pdf no la corta) y nadie tipea un slug de 60 letras.
  // La ficha redirige ese link al canónico; el QR sí lleva la URL completa.
  urlVisible: string | null;
  contacto: {
    lineas: string[];
    corredor: string | null;
  };
  nombreDeArchivo: string;
}

export function modeloDelPdf(listing: Listing, contacto: Contacto, siteUrl: string | null): ModeloDelPdf {
  const { precio, periodo } = partesDelPrecio(listing.price, listing.condition);
  const ruta = urlDePropiedad(listing);
  const urlDeLaFicha = siteUrl === null ? null : `${siteUrl}${ruta}`;

  return {
    id: listing.id,
    titulo: tituloDePropiedad(listing),
    operacion: listing.conditionLabel,
    tipo: listing.propertyTypeLabel,
    precio,
    periodo,
    expensas: formatearExpensas(listing.expenses),
    ubicacion: ubicacionPublicable(listing),
    destacados: destacadosDeLaFicha(listing.attributes),
    parrafos: parrafosDeDescripcion(listing.description),
    caracteristicas: caracteristicas(listing),
    amenities: etiquetasDeAmenities(listing.amenities),
    cercaDe: formatearAtributos(listing.nearbyZones).map(({ etiqueta, valor }) => ({ etiqueta, valor })),
    urlDeLaFicha,
    urlVisible: siteUrl === null ? null : `${siteUrl}${urlDePropiedadPorId(listing.id)}`.replace(/^https?:\/\//, ""),
    contacto: lineasDeContacto(contacto),
    nombreDeArchivo: nombreDeArchivo(listing),
  };
}

// La misma regla que el bloque "Ubicación" de la ficha: `showMap` manda sobre
// las coordenadas, y sin mapa publicado no se publica la dirección exacta.
export function ubicacionPublicable(listing: Listing): string {
  const { map, location } = listing;
  const conMapa = map.showMap && map.latitude !== null && map.longitude !== null;
  const direccion = location.fullAddress.trim();
  if (conMapa && direccion !== "") return direccion;
  return textoDeUbicacion(location);
}

// Agrupadas por sección, en el orden de la API. El tipo y la operación van
// primero, como en la ficha: en la sección general si viene, o en una propia.
function caracteristicas(listing: Listing): GrupoDeFilas[] {
  const primeras: Fila[] = [
    { etiqueta: "Tipo", valor: listing.propertyTypeLabel },
    { etiqueta: "Operación", valor: listing.conditionLabel },
  ];
  const grupos: GrupoDeFilas[] = agruparPorSeccion(listing.attributes)
    .map((seccion) => ({
      titulo: seccion.etiqueta,
      filas: formatearAtributos(seccion.atributos).map(({ etiqueta, valor }) => ({ etiqueta, valor })),
    }))
    .filter((grupo) => grupo.filas.length > 0);

  const general = etiquetaDeSeccion("general");
  const indice = grupos.findIndex((grupo) => grupo.titulo === general);
  if (indice === -1) return [{ titulo: general, filas: primeras }, ...grupos];
  return grupos.map((grupo, i) => (i === indice ? { ...grupo, filas: [...primeras, ...grupo.filas] } : grupo));
}

// Lo que el pie dice de la inmobiliaria, con el mismo criterio que el footer
// del sitio: un solo número (el de WhatsApp, o el teléfono si no hay) y el
// email. Lo que no está configurado no se dibuja (ver `getContacto`).
function lineasDeContacto(contacto: Contacto): ModeloDelPdf["contacto"] {
  const numero = contacto.whatsapp !== null ? whatsappLegible(contacto.whatsapp) : contacto.telefono;
  const partes = [numero === null ? null : `Número: ${numero}`, contacto.email].filter(
    (parte): parte is string => parte !== null,
  );

  return {
    lineas: partes.length === 0 ? [] : [partes.join(" · ")],
    // En una sola línea, para que el pie no crezca: con dos corredores, cada
    // uno con su matrícula entre paréntesis para que no se mezclen.
    corredor:
      contacto.corredores.length === 0
        ? null
        : contacto.corredores.length === 1
          ? `${rotuloDeCorredores(1)}: ${lineaDeCorredor(contacto.corredores[0])}`
          : `${rotuloDeCorredores(contacto.corredores.length)}: ${contacto.corredores
              .map((c) => `${c.nombre} (Mat. ${c.matricula})`)
              .join(" y ")}`,
  };
}

// `nazar-propiedades-1042-casa-en-venta-en-chacras-de-coria.pdf`: con el
// número, que es como la inmobiliaria la busca, y el slug para reconocerla en
// la carpeta de descargas. Solo ASCII: va en un header.
export function nombreDeArchivo(listing: Listing): string {
  const slug = slugDePropiedad(listing);
  return `nazar-propiedades-${listing.id}${slug === "" ? "" : `-${slug}`}.pdf`;
}
