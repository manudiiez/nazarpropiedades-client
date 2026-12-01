import type { FacetEntry, Facets, ListingFilters } from "@/lib/domain";

// Contenido editorial de la home: lo que no sale de la API.
//
// Las propiedades, los conteos y las zonas SÍ salen de la API (facets y el
// listado). Esto es lo que escribe la inmobiliaria: fotos de portada, las
// búsquedas que conviene sugerir, sus cifras y sus reseñas.

// TODO: fotos propias. Son las fotos de referencia del diseño (Unsplash); van
// sin optimizar (`unoptimized`) para no abrir `images.remotePatterns` a otro
// host por algo provisorio. Cuando haya fotos propias, a `public/` y se saca
// el `unoptimized`.
export function fotoDeReferencia(id: string, ancho = 900): string {
  return `https://images.unsplash.com/photo-${id}?w=${ancho}&q=70&auto=format&fit=crop`;
}

export interface FotoDelHero {
  src: string;
  // La leyenda dice qué se ve. Es también el `alt`.
  leyenda: string;
}

export const FOTOS_DEL_HERO: readonly FotoDelHero[] = [
  { src: fotoDeReferencia("1600210492486-724fe5c67fb0", 1800), leyenda: "Living con ventanal · Chacras de Coria" },
  { src: fotoDeReferencia("1600607687939-ce8a6c25118c", 1800), leyenda: "Casa 3 dormitorios · Benegas" },
  { src: fotoDeReferencia("1600566753190-17f0baa2a6c3", 1800), leyenda: "Cocina integrada · Palmares" },
  { src: fotoDeReferencia("1493809842364-78817add7ffb", 1800), leyenda: "Departamento · Quinta Sección" },
];

// Las búsquedas sugeridas. La etiqueta es texto editorial; los filtros usan
// los MISMOS slugs que la API (tipo, departamento, zona, amenity), y la home
// solo muestra las que facets confirma que tienen publicaciones: un atajo a
// una lista vacía es una promesa incumplida.
export interface BusquedaFrecuente {
  etiqueta: string;
  filtros: ListingFilters;
}

const MENDOZA = "mendoza";

export const BUSQUEDAS_FRECUENTES: readonly BusquedaFrecuente[] = [
  {
    etiqueta: "Departamentos en Ciudad",
    filtros: { propertyType: ["apartment"], province: MENDOZA, department: ["capital"] },
  },
  {
    etiqueta: "Casas en Chacras",
    filtros: {
      propertyType: ["house"],
      province: MENDOZA,
      department: ["lujan_de_cuyo"],
      zone: ["chacras_de_coria"],
    },
  },
  {
    etiqueta: "Terrenos en Luján",
    filtros: { propertyType: ["land"], province: MENDOZA, department: ["lujan_de_cuyo"] },
  },
  {
    etiqueta: "Alquileres en Godoy Cruz",
    filtros: { condition: ["rent"], province: MENDOZA, department: ["godoy_cruz"] },
  },
  {
    etiqueta: "Casas con pileta",
    filtros: { propertyType: ["house"], amenities: ["swimming_pool"] },
  },
];

// TODO: fotos propias de cada departamento. Las claves son los slugs de la API;
// un departamento sin foto se dibuja con el fondo `stone`.
export const FOTOS_DE_DEPARTAMENTOS: Readonly<Record<string, string>> = {
  capital: fotoDeReferencia("1522708323590-d24dbb6b0267"),
  godoy_cruz: fotoDeReferencia("1568605114967-8130f3a36994"),
  lujan_de_cuyo: fotoDeReferencia("1506377247377-2a5b3b417ebb"),
  guaymallen: fotoDeReferencia("1564013799919-ab600027ffc6"),
  maipu: fotoDeReferencia("1560493676-04071c5f467b"),
  las_heras: fotoDeReferencia("1464822759023-fed622ff2c3b"),
};

// TODO: cifras y reseñas reales. Hasta que la inmobiliaria las confirme,
// `confirmado: false` hace que la home las marque como "de ejemplo", igual que
// el diseño: una reseña inventada publicada como real es publicidad engañosa.
export interface Cifra {
  valor: string;
  // La leyenda completa (desktop) y la corta (mobile, tres columnas angostas).
  leyenda: string;
  leyendaCorta: string;
}

export interface Reseña {
  texto: string;
  autor: string;
}

export const CONFIANZA = {
  confirmado: false,
  cifras: [
    { valor: "[25]", leyenda: "años en el mercado mendocino", leyendaCorta: "años en el mercado" },
    { valor: "[1.200]", leyenda: "operaciones realizadas", leyendaCorta: "operaciones" },
    { valor: "[4,8] ★", leyenda: "en Google · [180] reseñas", leyendaCorta: "en Google" },
  ] satisfies Cifra[],
  reseñas: [
    {
      texto:
        "Vendimos la casa en dos meses. Nos tasaron con datos reales y nos tuvieron al tanto por WhatsApp de cada visita.",
      autor: "[Nombre], Godoy Cruz",
    },
    {
      texto:
        "Buscábamos departamento cerca del Parque y nos mandaron opciones que no estaban publicadas en otro lado.",
      autor: "[Nombre], Ciudad",
    },
    {
      texto: "Atención muy clara con los papeles del alquiler. Todo resuelto sin vueltas.",
      autor: "[Nombre], Luján de Cuyo",
    },
  ] satisfies Reseña[],
} as const;

export const FOTO_DE_TASACION = fotoDeReferencia("1570129477492-45c003edd2be", 1200);

// ── Qué accesos se ofrecen ────────────────────────────────────────────────
// Funciones puras sobre facets, que es la verdad sobre lo que hay publicado.

// Una búsqueda sugerida se ofrece solo si cada valor respaldado por facets
// tiene publicaciones. Las amenities no vienen en facets y no se pueden
// confirmar: pasan. Sin facets (la lectura falló) se ofrecen todas: el link
// funciona igual, y esconder los accesos por no saber cuántos hay es peor.
export function busquedasDisponibles(
  busquedas: readonly BusquedaFrecuente[],
  facets: Facets | null,
): BusquedaFrecuente[] {
  if (facets === null) return [...busquedas];

  const conPublicaciones = (entradas: readonly FacetEntry[]) =>
    new Set(entradas.filter((e) => e.count > 0).map((e) => e.value));
  const departamentos = facets.provinces.flatMap((p) => p.departments);
  const disponibles = {
    condition: conPublicaciones(facets.conditions),
    propertyType: conPublicaciones(facets.propertyTypes),
    province: conPublicaciones(facets.provinces),
    department: conPublicaciones(departamentos),
    zone: conPublicaciones(departamentos.flatMap((d) => d.zones)),
  };

  return busquedas.filter(({ filtros }) =>
    (Object.keys(disponibles) as (keyof typeof disponibles)[]).every((clave) => {
      const valor = filtros[clave];
      const valores = valor === undefined ? [] : Array.isArray(valor) ? valor : [valor];
      return valores.every((v) => disponibles[clave].has(v));
    }),
  );
}

export interface DepartamentoDestacado extends FacetEntry {
  // El departamento no sabe a qué provincia pertenece; el link la necesita
  // para que el filtro del listado muestre los departamentos vecinos.
  province: string;
}

// Los que más propiedades tienen, y nunca uno con 0: un acceso a una lista
// vacía es una promesa incumplida. (En el filtro del listado un 0 sí se
// muestra, deshabilitado, porque ahí informa qué existe; acá es un atajo.)
export function departamentosDestacados(facets: Facets, cantidad: number): DepartamentoDestacado[] {
  return facets.provinces
    .flatMap((provincia) =>
      provincia.departments.map(({ value, label, count }) => ({
        value,
        label,
        count,
        province: provincia.value,
      })),
    )
    .filter((departamento) => departamento.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, cantidad);
}
