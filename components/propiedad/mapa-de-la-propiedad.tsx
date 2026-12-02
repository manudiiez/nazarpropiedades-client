"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { ESTILO_DEL_MAPA, circulo, token } from "@/components/propiedades/mapa/comun";
import type { MapPoint } from "@/lib/domain";

// El mapa de la ficha: un pin si la ubicación es exacta, un área si es
// aproximada. El punto ya viene decidido por el server (`getUbicacionPublicada`):
// con `approx` es la coordenada DESPLAZADA de la API, nunca la real.
//
// `cooperativeGestures`: el mapa está en medio de la página, y sin eso el
// scroll con la rueda o con un dedo hace zoom en vez de bajar.

// Sin `range` se dibuja un área de este radio: un pin sobre un punto
// desplazado diría "es acá", que es justo lo que el propietario no quiere.
const RADIO_POR_DEFECTO = 400;

export function MapaDeLaPropiedad({ punto }: { punto: MapPoint }) {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelado = false;
    let quitar: (() => void) | null = null;

    (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelado || contenedor.current === null) return;

      const centro: [number, number] = [punto.longitude, punto.latitude];
      const aproximado = punto.precision === "approx";
      const radio = punto.range ?? RADIO_POR_DEFECTO;
      const m = new maplibregl.Map({
        container: contenedor.current,
        style: ESTILO_DEL_MAPA,
        center: centro,
        zoom: aproximado ? 14 : 15,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
      quitar = () => m.remove();
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      if (aproximado) {
        const area = circulo(punto.longitude, punto.latitude, radio);
        m.fitBounds(
          area.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(area[0], area[0])),
          { padding: 32, duration: 0 },
        );
        m.on("load", () => {
          m.addSource("area", {
            type: "geojson",
            data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [area] } },
          });
          m.addLayer({ id: "area-relleno", type: "fill", source: "area", paint: { "fill-color": token("--color-accent"), "fill-opacity": 0.12 } });
          m.addLayer({ id: "area-borde", type: "line", source: "area", paint: { "line-color": token("--color-accent"), "line-width": 2 } });
        });
      } else {
        new maplibregl.Marker({ color: token("--color-accent") }).setLngLat(centro).addTo(m);
      }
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
