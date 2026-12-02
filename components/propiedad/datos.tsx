import type { AttributeItem } from "@/lib/domain";
import { etiquetasDeAmenities, formatearAtributos, type Destacado } from "@/lib/format";
import { Bloque } from "./seccion";

// Las cifras debajo del precio: 3 columnas en mobile, una fila desde tablet.
export function Destacados({ destacados }: { destacados: Destacado[] }) {
  if (destacados.length === 0) return null;
  return (
    <dl className="grid grid-cols-3 border-t border-line md:flex md:border-b">
      {destacados.map((d) => (
        // `flex-col-reverse`: en pantalla la cifra va arriba, pero el lector
        // de pantalla lee el par en orden (término, valor).
        <div key={d.etiqueta} className="flex flex-col-reverse gap-px border-b border-line py-3.5 md:flex-1 md:border-0 lg:gap-0.5 lg:py-4.5">
          <dt className="text-caption text-muted lg:text-small">{d.etiqueta}</dt>
          <dd className="text-lead font-medium tabular-nums lg:text-title">{d.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

// "Características": pares nombre/valor en una lista (dos columnas desde
// tablet). Las etiquetas y los sufijos los manda la API; el tipo y la
// operación van primero, como en el diseño.
//
// Los atributos vienen agrupados por sección, pero el diseño los muestra en
// una sola lista: se respeta el orden de la respuesta, que ya viene por
// prioridad. Un bloque vacío (sin strategy para ese tipo y operación) no se
// dibuja.
export function ListaDeDatos({
  titulo,
  atributos,
  primeros = [],
}: {
  titulo: string;
  atributos: AttributeItem[];
  primeros?: { etiqueta: string; valor: string }[];
}) {
  const filas = [...primeros, ...formatearAtributos(atributos)];
  if (filas.length === 0) return null;

  return (
    <Bloque titulo={titulo}>
      <dl className="grid md:grid-cols-2 md:gap-x-10">
        {filas.map((fila, i) => (
          <div key={`${fila.etiqueta}-${i}`} className="flex justify-between gap-4 border-b border-line py-3 text-ui lg:py-3.25">
            <dt className="text-ink-soft">{fila.etiqueta}</dt>
            <dd className="text-right font-medium">{fila.valor}</dd>
          </div>
        ))}
      </dl>
    </Bloque>
  );
}

export function Amenities({ amenities }: { amenities: AttributeItem[] }) {
  const etiquetas = etiquetasDeAmenities(amenities);
  if (etiquetas.length === 0) return null;
  return (
    <Bloque titulo="Amenities">
      <ul className="flex flex-wrap gap-2">
        {etiquetas.map((etiqueta) => (
          <li key={etiqueta} className="flex h-9 items-center border border-line bg-surface px-3 text-small lg:h-9.5 lg:px-3.5 lg:text-ui">
            {etiqueta}
          </li>
        ))}
      </ul>
    </Bloque>
  );
}
