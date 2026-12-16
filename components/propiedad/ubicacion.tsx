import { getUbicacionPublicada } from "@/lib/data/queries";
import type { Listing } from "@/lib/domain";
import { textoDeUbicacion } from "@/lib/format";
import { MapaDeLaPropiedad } from "./mapa-de-la-propiedad";
import { Bloque } from "./seccion";

// La ubicación, con las reglas del contrato:
//
//  1. `showMap` MANDA sobre las coordenadas: con `false` no hay mapa aunque
//     haya lat/lng.
//  2. Con mapa, la ubicación es siempre la exacta (issue #72): pin y
//     dirección completa.
//  3. Sin punto publicable, queda la zona en texto.
//
// Va en su propio `<Suspense>`: el mapa no es lo primero que se lee, y la
// ficha no lo espera.
export async function Ubicacion({ listing }: { listing: Listing }) {
  const punto = await getUbicacionPublicada(listing);
  const zona = textoDeUbicacion(listing.location);

  const leyenda =
    punto !== null
      ? listing.location.fullAddress
      : `${zona === "" ? "" : `${zona} · `}Te pasamos la dirección exacta al coordinar la visita.`;

  return (
    <Bloque titulo="Ubicación">
      {punto === null ? null : <MapaDeLaPropiedad punto={punto} />}
      <p className="text-ui leading-normal text-ink-soft">{leyenda}</p>
    </Bloque>
  );
}

export function UbicacionCargando() {
  return (
    <Bloque titulo="Ubicación">
      <div className="h-55 animate-pulse bg-line-soft lg:h-85" />
    </Bloque>
  );
}
