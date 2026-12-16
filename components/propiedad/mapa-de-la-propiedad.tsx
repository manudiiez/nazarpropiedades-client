"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { ESTILO_DEL_MAPA, token } from "@/components/propiedades/mapa/comun";
import type { MapPoint } from "@/lib/domain";

// El mapa de la ficha: un pin en la ubicación de la propiedad
// (`getUbicacionPublicada`), que siempre es la exacta.
//
// `cooperativeGestures`: el mapa está en medio de la página, y sin eso el
// scroll con la rueda o con un dedo hace zoom en vez de bajar.

export function MapaDeLaPropiedad({ punto }: { punto: MapPoint }) {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelado = false;
    let quitar: (() => void) | null = null;

    (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelado || contenedor.current === null) return;

      const centro: [number, number] = [punto.longitude, punto.latitude];
      const m = new maplibregl.Map({
        container: contenedor.current,
        style: ESTILO_DEL_MAPA,
        center: centro,
        zoom: 15,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
      quitar = () => m.remove();
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      new maplibregl.Marker({ color: token("--color-accent") }).setLngLat(centro).addTo(m);
    })();

    return () => {
      cancelado = true;
      quitar?.();
    };
  }, [punto]);

  return (
    // El contenedor de MapLibre va adentro de una caja absoluta: su CSS le
    // pone `position: relative` y pisaría el `absolute`.
    <div className="relative h-55 overflow-hidden bg-line-soft lg:h-85">
      <div className="absolute inset-0">
        <div ref={contenedor} className="h-full w-full" />
      </div>
    </div>
  );
}
