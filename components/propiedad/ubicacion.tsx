import { getUbicacionPublicada } from "@/lib/data/queries";
import type { Listing } from "@/lib/domain";
import { textoDeUbicacion } from "@/lib/format";
import { MapaDeLaPropiedad } from "./mapa-de-la-propiedad";
import { Bloque } from "./seccion";

// La ubicación, con las reglas del contrato:
//
//  1. `showMap` MANDA sobre las coordenadas: con `false` no hay mapa aunque
//     haya lat/lng.
//  2. Con `mode` distinto de `exact` el propietario pidió mostrar el área: ni
//     la coordenada real ni la dirección completa salen en el HTML. El punto
//     del mapa es el desplazado que calcula la API (`getUbicacionPublicada`).
//  3. Sin punto publicable, queda la zona en texto.
//
// Va en su propio `<Suspense>`: el punto aproximado es un pedido más, y la
// ficha no lo espera.
export async function Ubicacion({ listing }: { listing: Listing }) {
  const punto = await getUbicacionPublicada(listing);
  const zona = textoDeUbicacion(listing.location);
  const exacta = punto?.precision === "exact";

  const leyenda = exacta
    ? listing.location.fullAddress
    : `${zona === "" ? "" : `${zona} · `}${punto === null ? "" : "Ubicación aproximada. "}Te pasamos la dirección exacta al coordinar la visita.`;

  return (
    <Bloque titulo="Ubicación">
      {punto === null ? null : <MapaDeLaPropiedad punto={punto} />}
      <p className="text-small leading-normal text-muted lg:text-ui">{leyenda}</p>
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
