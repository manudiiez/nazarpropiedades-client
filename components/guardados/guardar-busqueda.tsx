"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { BOTON, FONDO_DE_PANEL } from "@/components/ui/estilos";
import { IconoCerrar, IconoCheck, IconoGuardar } from "@/components/ui/iconos";
import { useBusquedasGuardadas } from "./almacen";

// "Guardar búsqueda": deja los filtros actuales en este navegador para volver
// con un clic desde el panel de guardados. Diseño: "Catalogo 6b", modos save y
// saved, SIN el canal ni la frecuencia de aviso: decisión del issue #56, no se
// mandan alertas ni sale nada del dispositivo.
//
// El modal es un `popover` nativo (cierra con Esc y clic afuera). Sin
// JavaScript no hay localStorage, así que el botón no se dibuja hasta hidratar.

const sinSuscripcion = () => () => {};

export function GuardarBusqueda({
  url,
  titulo,
  resumen,
  variante = "contorno",
  id,
}: {
  url: string;
  titulo: string;
  resumen: string[];
  variante?: "contorno" | "principal" | "texto";
  // Hay dos botones en la página (encabezado y lista vacía): ids distintos.
  id: string;
}) {
  const { busquedas, guardar } = useBusquedasGuardadas();
  const [recienGuardada, setRecienGuardada] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const yaGuardada = busquedas.some((b) => b.url === url);
  // `false` en el servidor y al hidratar, `true` después: el botón aparece
  // solo cuando guardar puede funcionar.
  const hidratado = useSyncExternalStore(sinSuscripcion, () => true, () => false);

  const estilo = {
    contorno:
      "flex h-10 items-center gap-2 border border-ink bg-surface px-3.5 text-small font-medium hover:bg-canvas",
    principal: `${BOTON.principalCompacto} gap-2`,
    texto: "flex h-10 items-center gap-1.5 px-1 text-small font-medium underline hover:text-accent",
  }[variante];

  if (!hidratado) return null;

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        onClick={() => setRecienGuardada(false)}
        className={estilo}
      >
        <IconoGuardar className="size-4" />
        {yaGuardada ? "Búsqueda guardada" : "Guardar búsqueda"}
      </button>

      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-labelledby={`${id}-titulo`}
        className={`fixed inset-x-4 top-1/2 m-0 mx-auto max-w-120 -translate-y-1/2 border-0 bg-surface p-7 text-ink shadow-modal ${FONDO_DE_PANEL}`}
      >
        {recienGuardada ? (
          <div className="flex flex-col items-center gap-3.5 text-center">
            <span className="flex size-15 items-center justify-center rounded-full bg-canvas">
              <IconoCheck className="size-7" />
            </span>
            <h2 id={`${id}-titulo`} className="text-title-sm font-medium">
              Listo, la guardaste
            </h2>
            <p className="text-ui text-muted">
              La encontrás en el corazón de arriba, en “Búsquedas guardadas”. Queda en este
              dispositivo.
            </p>
            <button type="button" onClick={() => panel.current?.hidePopover()} className={`${BOTON.contorno} mt-2`}>
              Seguir viendo propiedades
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <h2 id={`${id}-titulo`} className="text-title-sm font-medium">
                  Guardar búsqueda
                </h2>
                <p className="text-ui text-muted">
                  La guardamos en este navegador para que vuelvas a ella con un clic.
                </p>
              </div>
              <button
                type="button"
                onClick={() => panel.current?.hidePopover()}
                aria-label="Cerrar"
                className="flex size-10 flex-none items-center justify-center bg-canvas hover:text-accent"
              >
                <IconoCerrar className="size-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5 bg-canvas px-4 py-3.5">
              <span className="text-caption text-muted">Tu búsqueda</span>
              <p className="text-ui font-medium">{titulo}</p>
              {resumen.length === 0 ? null : (
                <ul className="flex flex-wrap gap-1.5">
                  {resumen.map((r) => (
                    <li key={r} className="flex h-7 items-center border border-line bg-surface px-2.5 text-caption font-medium">
                      {r}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                guardar({ url, titulo, resumen, guardadaEl: new Date().toISOString() });
                setRecienGuardada(true);
              }}
              className={`${BOTON.principal} w-full`}
            >
              Guardar
            </button>
          </div>
        )}
      </div>
    </>
  );
}
