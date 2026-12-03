"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Map as MapaMapLibre, Marker } from "maplibre-gl";
import { IconoBuscar, IconoCerrar } from "@/components/ui/iconos";
import { aplicarFiltros } from "@/lib/actions/filtros";
import { propiedadesPorIds } from "@/lib/actions/listado";
import type { ListingSummary, MapArea, MapPoint } from "@/lib/domain";
import { PARAMS, areaAUrl } from "@/lib/filters";
import {
  formatearPrecioCorto,
  partesDelPrecio,
  resumenDeKeyAttributes,
  tituloDePropiedad,
  urlDePropiedad,
} from "@/lib/format";
import { ESTILO_DEL_MAPA, circulo, token } from "./comun";
import { useSeleccion } from "./seleccion";

// El mapa del catálogo: un pin con el precio por cada propiedad de la
// búsqueda (todas, no solo la página: `GET /public/listings/map`), la tarjeta
// del pin elegido y "Buscar en esta zona" al mover el mapa.
//
// MapLibre + OpenFreeMap (decisión del issue #56): sin API key ni cuenta, y
// los mapas los sirve OpenFreeMap. La atribución a OpenStreetMap es
// obligatoria y la dibuja MapLibre.
//
// PRIVACIDAD: la decide la API. Con `precision: "approx"` la coordenada ya
// viene desplazada dentro de `range` metros y la real no sale nunca; acá se
// dibuja tal cual, con el pin punteado y el área sombreada. Nada de este
// componente intenta "corregir" un punto aproximado.

// Ciudad de Mendoza: donde abre el mapa si no hay ningún punto.
const CENTRO_POR_DEFECTO: [number, number] = [-68.8458, -32.8895];
const ZOOM_POR_DEFECTO = 11;

interface EstadoDeSeleccion {
  resaltada: number | null;
  elegida: number | null;
}

function pintar(id: number, elemento: HTMLElement, { resaltada, elegida }: EstadoDeSeleccion) {
  const estado = id === elegida ? "elegido" : id === resaltada ? "resaltado" : "";
  elemento.dataset.estado = estado;
  // El resaltado y el elegido van arriba de los demás.
  elemento.style.zIndex = estado === "" ? "" : estado === "elegido" ? "3" : "2";
}

// Dónde abre el mapa: donde se concentra la mayoría de los puntos, no el
// rectángulo que los contiene a todos. Con una finca en Junín y el resto en
// el Gran Mendoza, encuadrar todo abría tan lejos que los pines del centro se
// pisaban unos con otros. Se recorta el 10% de cada punta por latitud y por
// longitud (con pocos puntos no se recorta nada); los de afuera siguen en el
// mapa, a un arrastre.
function encuadreInicial(puntos: MapPoint[]): [[number, number], [number, number]] {
  const recorte = puntos.length >= 10 ? Math.floor(puntos.length * 0.1) : 0;
  const lats = puntos.map((p) => p.latitude).sort((a, b) => a - b);
  const lngs = puntos.map((p) => p.longitude).sort((a, b) => a - b);
  const ultimo = puntos.length - 1 - recorte;
  return [
    [lngs[recorte], lats[recorte]],
    [lngs[ultimo], lats[ultimo]],
  ];
}

export function MapaDeResultados({
  puntos,
  falla,
  query,
  area,
  total,
}: {
  puntos: MapPoint[];
  // El mensaje si no se pudieron cargar los puntos.
  falla: string | null;
  // Los filtros actuales como query string, para "Buscar en esta zona".
  query: string;
  area: MapArea | undefined;
  // El total de la búsqueda, para decir cuántas no tienen ubicación.
  total: number;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaMapLibre | null>(null);
  const marcadores = useRef(new Map<number, Marker>());
  const [movido, setMovido] = useState(false);
  const [buscando, empezar] = useTransition();
  const { resaltada, elegida, resaltar, elegir } = useSeleccion();
  // Los pines se crean a medida que entran en la vista, desde los eventos del
  // mapa: leen la selección de una ref para nacer ya pintados.
  const estadoActual = useRef<EstadoDeSeleccion>({ resaltada, elegida });
  const sincronizarRef = useRef<(() => void) | null>(null);

  // ── Crear el mapa una vez ────────────────────────────────────────────────
  useEffect(() => {
    let cancelado = false;
    const lista = marcadores.current;

    (async () => {
      // MapLibre toca `window`: se carga recién en el navegador.
      const maplibregl = await import("maplibre-gl");
      if (cancelado || contenedor.current === null) return;

      const m = new maplibregl.Map({
        container: contenedor.current,
        style: ESTILO_DEL_MAPA,
        center: CENTRO_POR_DEFECTO,
        zoom: ZOOM_POR_DEFECTO,
        attributionControl: { compact: true },
        cooperativeGestures: false,
      });
      mapa.current = m;
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      // Encuadre inicial: el área buscada, o donde se concentran los puntos.
      if (area !== undefined) {
        m.fitBounds([[area.lngMin, area.latMin], [area.lngMax, area.latMax]], { duration: 0 });
      } else if (puntos.length > 0) {
        m.fitBounds(encuadreInicial(puntos), { padding: 48, maxZoom: 15, duration: 0 });
      }

      // Las áreas de los puntos aproximados, sombreadas debajo de los pines.
      m.on("load", () => {
        m.addSource("areas", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: puntos
              .filter((p) => p.precision === "approx" && p.range !== null)
              .map((p) => ({
                type: "Feature" as const,
                properties: { id: p.id },
                geometry: { type: "Polygon" as const, coordinates: [circulo(p.longitude, p.latitude, p.range!)] },
              })),
          },
        });
        m.addLayer({ id: "areas-relleno", type: "fill", source: "areas", paint: { "fill-color": token("--color-ink"), "fill-opacity": 0.06 } });
        m.addLayer({
          id: "areas-borde",
          type: "line",
          source: "areas",
          paint: { "line-color": token("--color-ink"), "line-opacity": 0.35, "line-width": 1, "line-dasharray": [2, 2] },
        });
      });

      // Un pin por punto: un botón con el precio. Se pinta con clases y el
      // estado va en `data-estado`, así los cambios no recrean el marcador.
      const crearMarcador = (punto: MapPoint): Marker => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.textContent = formatearPrecioCorto(punto.price);
        boton.setAttribute(
          "aria-label",
          `${formatearPrecioCorto(punto.price)}${punto.precision === "approx" ? ", ubicación aproximada" : ""}`,
        );
        boton.className =
          "h-7.5 cursor-pointer border bg-surface px-2.5 text-caption font-medium whitespace-nowrap text-ink tabular-nums shadow-popover " +
          (punto.precision === "approx" ? "border-dashed border-ink " : "border-line ") +
          "data-[estado=resaltado]:border-ink data-[estado=resaltado]:bg-ink data-[estado=resaltado]:text-white " +
          "data-[estado=elegido]:border-accent data-[estado=elegido]:bg-accent data-[estado=elegido]:text-white";
        boton.addEventListener("click", (evento) => {
          evento.stopPropagation();
          elegir(punto.id);
        });
        boton.addEventListener("mouseenter", () => resaltar(punto.id));
        boton.addEventListener("mouseleave", () => resaltar(null));
        pintar(punto.id, boton, estadoActual.current);
        return new maplibregl.Marker({ element: boton }).setLngLat([punto.longitude, punto.latitude]).addTo(m);
      };

      // Solo hay pines para lo que se ve (con un margen, para que al
      // arrastrar no aparezcan de golpe en el borde): con cientos de puntos,
      // un elemento del DOM por cada uno hace que el mapa se arrastre a
      // tirones. Los puntos ya están todos en memoria (un solo pedido,
      // cacheado): esto decide qué se DIBUJA, no qué se pide. El elegido se
      // queda aunque salga de la vista, porque su tarjeta está abierta.
      const sincronizar = () => {
        const b = m.getBounds();
        const margenLat = (b.getNorth() - b.getSouth()) * 0.25;
        const margenLng = (b.getEast() - b.getWest()) * 0.25;
        const sur = b.getSouth() - margenLat;
        const norte = b.getNorth() + margenLat;
        const oeste = b.getWest() - margenLng;
        const este = b.getEast() + margenLng;
        const enVista = new Set<number>();
        for (const p of puntos) {
          if (p.latitude >= sur && p.latitude <= norte && p.longitude >= oeste && p.longitude <= este) enVista.add(p.id);
        }
        const elegidaAhora = estadoActual.current.elegida;
        if (elegidaAhora !== null) enVista.add(elegidaAhora);

        for (const [id, marcador] of lista) {
          if (!enVista.has(id)) {
            marcador.remove();
            lista.delete(id);
          }
        }
        for (const p of puntos) {
          if (enVista.has(p.id) && !lista.has(p.id)) lista.set(p.id, crearMarcador(p));
        }
      };
      sincronizarRef.current = sincronizar;
      sincronizar();
      m.on("moveend", sincronizar);

      // Clic en el mapa (no en un pin): se cierra la tarjeta.
      m.on("click", () => elegir(null));
      // Solo un movimiento del visitante ofrece "Buscar en esta zona"; el
      // encuadre inicial no (`originalEvent` lo distingue).
      m.on("moveend", (evento: { originalEvent?: unknown }) => {
        if (evento.originalEvent) setMovido(true);
      });
    })();

    return () => {
      cancelado = true;
      sincronizarRef.current = null;
      lista.clear();
      mapa.current?.remove();
      mapa.current = null;
    };
    // Se crea una sola vez: una búsqueda nueva remonta el componente.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Pintar el estado de cada pin ─────────────────────────────────────────
  useEffect(() => {
    estadoActual.current = { resaltada, elegida };
    for (const [id, marcador] of marcadores.current) pintar(id, marcador.getElement(), { resaltada, elegida });
    // El elegido tiene que tener pin aunque esté fuera de la vista.
    if (elegida !== null && !marcadores.current.has(elegida)) sincronizarRef.current?.();
  }, [resaltada, elegida, puntos]);

  const buscarAca = () => {
    const m = mapa.current;
    if (m === null) return;
    const b = m.getBounds();
    const datos = new FormData();
    for (const [clave, valor] of new URLSearchParams(query)) {
      if (clave !== PARAMS.area && clave !== PARAMS.pagina) datos.append(clave, valor);
    }
    datos.append(PARAMS.area, areaAUrl({ latMin: b.getSouth(), latMax: b.getNorth(), lngMin: b.getWest(), lngMax: b.getEast() }));
    // La misma Server Action que el formulario: valida y redirige a la URL
    // canónica, así el área queda en el link compartido.
    empezar(() => aplicarFiltros(datos));
  };

  const sinUbicacion = area === undefined ? Math.max(0, total - puntos.length) : 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-line-soft">
      {/* El contenedor de MapLibre va adentro de una caja absoluta: su CSS
          le pone `position: relative` y pisaría el `absolute` acá. */}
      <div className="absolute inset-0">
        <div ref={contenedor} className="h-full w-full" />
      </div>

      {movido ? (
        <button
          type="button"
          onClick={buscarAca}
          disabled={buscando}
          className="absolute top-4 left-1/2 z-10 flex h-10.5 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4.5 text-small font-medium text-white shadow-float disabled:opacity-60"
        >
          <IconoBuscar className="size-4" />
          {buscando ? "Buscando…" : "Buscar en esta zona"}
        </button>
      ) : null}

      {falla !== null ? (
        <p className="absolute inset-x-4 top-4 z-10 bg-surface p-3 text-small shadow-popover">{falla}</p>
      ) : sinUbicacion > 0 ? (
        <p className="absolute bottom-3 left-3 z-10 bg-white/94 px-2.5 py-1.5 text-caption text-ink-soft">
          {sinUbicacion === 1
            ? "1 propiedad no muestra su ubicación en el mapa"
            : `${sinUbicacion} propiedades no muestran su ubicación en el mapa`}
        </p>
      ) : null}

      {elegida === null ? null : <TarjetaDelPin key={elegida} id={elegida} cerrar={() => elegir(null)} />}
    </div>
  );
}

// La tarjeta del pin elegido. Los puntos del mapa traen precio y tipo, no la
// foto ni el título: se piden por id (Server Action, cacheada) y se guardan
// para no volver a pedir la misma.
const cache = new Map<number, ListingSummary | null>();

function TarjetaDelPin({ id, cerrar }: { id: number; cerrar: () => void }) {
  const [propiedad, setPropiedad] = useState<ListingSummary | null | undefined>(cache.get(id));

  // Se monta una por pin (`key={id}`): el estado arranca de la caché y solo
  // se pide lo que falta.
  useEffect(() => {
    if (cache.has(id)) return;
    let vigente = true;
    propiedadesPorIds([id]).then(([encontrada]) => {
      cache.set(id, encontrada ?? null);
      if (vigente) setPropiedad(encontrada ?? null);
    });
    return () => {
      vigente = false;
    };
  }, [id]);

  return (
    <div className="absolute inset-x-4 bottom-4 z-10 flex gap-3 bg-surface p-2.5 shadow-modal md:right-auto md:w-90">
      {propiedad === undefined ? (
        <p className="p-3 text-small text-muted">Cargando…</p>
      ) : propiedad === null ? (
        <p className="p-3 text-small text-muted">Esta propiedad ya no está publicada.</p>
      ) : (
        <Link href={urlDePropiedad(propiedad)} className="group flex min-w-0 flex-1 gap-3">
          <div className="relative h-21 w-28 flex-none bg-stone">
            {propiedad.coverPhoto === null ? null : (
              <Image src={propiedad.coverPhoto.url} alt="" fill sizes="112px" className="object-cover" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <PrecioDeTarjeta propiedad={propiedad} />
            <span className="text-small leading-snug font-medium group-hover:text-accent">{tituloDePropiedad(propiedad)}</span>
            <span className="truncate text-caption text-muted">{resumenDeKeyAttributes(propiedad.keyAttributes).slice(0, 3).join(" · ")}</span>
          </div>
        </Link>
      )}
      <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex size-8 flex-none items-start justify-center pt-1 text-muted hover:text-ink">
        <IconoCerrar className="size-4" />
      </button>
    </div>
  );
}

function PrecioDeTarjeta({ propiedad }: { propiedad: ListingSummary }) {
  const { precio, periodo } = partesDelPrecio(propiedad.price, propiedad.condition);
  return (
    <span className="text-lead font-medium tabular-nums">
      {precio}
      {periodo === null ? null : <span className="text-caption font-normal text-muted"> {periodo}</span>}
    </span>
  );
}
