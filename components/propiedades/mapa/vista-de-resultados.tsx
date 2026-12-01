"use client";

import { useState, useSyncExternalStore } from "react";
import type { MapArea, MapPoint } from "@/lib/domain";
import { MapaDeResultados } from "./mapa-de-resultados";
import { ProveedorDeSeleccion } from "./seleccion";

// Cómo se reparten la lista y el mapa. Diseño: "Catalogo 6b", modos results,
// grid y map (mobile).
//
// - Desktop: lista al 60% y mapa al 40%, fijo mientras se baja por la lista.
//   "Grilla" lo saca y la lista ocupa todo el ancho, en 3 o 4 columnas.
// - Mobile y tablet: la lista, y un botón abajo que cambia a ver el mapa.
//
// Se monta UN solo mapa, según el ancho: dos (uno escondido con CSS)
// cargarían MapLibre y los mapas dos veces. El servidor no sabe el ancho, y
// el mapa es solo de cliente igual: aparece al hidratar.
//
// La elección Grilla/Mapa no viaja en la URL: es cómo se mira la misma lista,
// no otra lista, y otra URL para el mismo contenido es lo que se evita.

const DESKTOP = "(min-width: 1069px)";

function suscribirAncho(avisar: () => void) {
  const consulta = window.matchMedia(DESKTOP);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

export function VistaDeResultados({
  encabezado,
  acciones,
  lista,
  puntos,
  falla,
  query,
  area,
  total,
}: {
  encabezado: React.ReactNode;
  acciones: React.ReactNode;
  lista: React.ReactNode;
  puntos: MapPoint[];
  falla: string | null;
  query: string;
  area: MapArea | undefined;
  total: number;
}) {
  const esDesktop = useSyncExternalStore(suscribirAncho, () => window.matchMedia(DESKTOP).matches, () => false);
  const [conMapa, setConMapa] = useState(true);
  const [mapaEnMovil, setMapaEnMovil] = useState(false);

  const mapa = <MapaDeResultados puntos={puntos} falla={falla} query={query} area={area} total={total} />;

  return (
    <ProveedorDeSeleccion>
      <div className="group/vista lg:flex lg:gap-6" data-vista={esDesktop && conMapa ? "mapa" : "grilla"}>
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-4">
            {encabezado}
            <div className="flex items-start justify-between gap-2.5 md:justify-end">
              {/* Grilla | Mapa, solo en desktop: en mobile está el botón de abajo. */}
              <fieldset className="hidden gap-0.5 bg-canvas p-0.75 lg:flex">
                <legend className="sr-only">Vista</legend>
                {[
                  { valor: false, etiqueta: "Grilla" },
                  { valor: true, etiqueta: "Mapa" },
                ].map((opcion) => (
                  <button
                    key={opcion.etiqueta}
                    type="button"
                    aria-pressed={conMapa === opcion.valor}
                    onClick={() => setConMapa(opcion.valor)}
                    className="h-8.5 px-3 text-small font-medium aria-pressed:bg-surface aria-pressed:shadow-card"
                  >
                    {opcion.etiqueta}
                  </button>
                ))}
              </fieldset>
              {acciones}
            </div>
          </div>
          {/* En mobile, con el mapa abierto la lista se esconde (no se
              desmonta: "Cargar más" conserva lo que sumó). */}
          <div className={!esDesktop && mapaEnMovil ? "hidden" : ""}>{lista}</div>
          {/* El mapa en mobile ocupa la pantalla debajo de los filtros. La
              altura descuenta la barra de filtros fija: no tiene token. */}
          {!esDesktop && mapaEnMovil ? <div className="-mx-4 h-[calc(100svh-11rem)] md:-mx-10">{mapa}</div> : null}
        </div>

        {esDesktop && conMapa ? (
          // Fijo mientras se baja por la lista, debajo de la barra de filtros
          // (que también es fija): la altura la descuenta, no tiene token.
          <aside aria-label="Mapa de resultados" className="sticky top-30 h-[calc(100dvh-9rem)] w-2/5 flex-none">
            {mapa}
          </aside>
        ) : null}
      </div>

      {/* Mapa / Lista en mobile: abajo al centro, como en el diseño. */}
      {esDesktop ? null : (
        <button
          type="button"
          onClick={() => {
            setMapaEnMovil(!mapaEnMovil);
            window.scrollTo({ top: 0 });
          }}
          className="fixed bottom-6 left-1/2 z-30 flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 text-ui font-medium text-white shadow-modal"
        >
          {mapaEnMovil ? "Lista" : "Mapa"}
        </button>
      )}
    </ProveedorDeSeleccion>
  );
}
