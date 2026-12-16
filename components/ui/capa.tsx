"use client";

import { useEffect, useRef } from "react";

// Una capa que cubre toda la pantalla con un panel adentro: el menú mobile,
// los paneles de filtros, el de guardados y el modal de guardar búsqueda.
//
// Es un `popover` nativo (abre con `popoverTarget`, cierra con Esc, va en la
// capa superior encima de todo, y abre sin JavaScript), pero el popover ES la
// capa entera, no solo el panel. Por qué: el cierre automático del popover
// con un clic afuera NO se come ese clic — el clic sigue de largo y activa lo
// que haya debajo (un link, una tarjeta), y su `::backdrop` tampoco lo frena.
// Con la capa cubriendo todo, un clic afuera del panel cae en la capa, que se
// cierra, y no llega a nada más. Recién el clic siguiente interactúa.
//
// Sin JavaScript se cierra con su botón de cerrar o con Esc.

const ALINEACION = {
  // El menú: baja desde arriba, a todo el ancho.
  arriba: "items-start",
  // La hoja de filtros de mobile: sube desde abajo.
  abajo: "items-end",
  // Paneles laterales de desktop.
  derecha: "justify-end",
  // Modales. Son los únicos que pueden quedar más altos que la pantalla
  // (un teclado abierto en mobile) y no tienen scroll propio: scrollea la capa.
  centro: "items-center justify-center overflow-y-auto p-4",
} as const;

export function cerrarCapa(id: string): void {
  document.getElementById(id)?.hidePopover();
}

export function Capa({
  id,
  etiqueta,
  etiquetadaPor,
  rol,
  posicion,
  panel,
  alCambiar,
  children,
}: {
  id: string;
  // Nombre accesible: un texto, o el id del título que lo nombra.
  etiqueta?: string;
  etiquetadaPor?: string;
  rol?: "dialog";
  posicion: keyof typeof ALINEACION;
  // Las clases del panel (tamaño, fondo, layout interno).
  panel: string;
  alCambiar?: (abierta: boolean) => void;
  children: React.ReactNode;
}) {
  const capa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elemento = capa.current;
    if (elemento === null || alCambiar === undefined) return;
    const avisar = (evento: Event) => alCambiar((evento as ToggleEvent).newState === "open");
    elemento.addEventListener("toggle", avisar);
    return () => elemento.removeEventListener("toggle", avisar);
  }, [alCambiar]);

  return (
    <div
      ref={capa}
      id={id}
      popover="auto"
      role={rol}
      aria-label={etiqueta}
      aria-labelledby={etiquetadaPor}
      // Solo un clic en la capa misma (afuera del panel) la cierra.
      onClick={(evento) => {
        if (evento.target === capa.current) capa.current.hidePopover();
      }}
      // El popover trae márgenes, borde, tamaño y `overflow: auto` del
      // navegador: se resetean para que cubra la pantalla y no sume un scroll
      // propio al del panel. `overscroll-contain` corta el encadenamiento: al
      // llegar al final de la lista no se pone a scrollear la página de atrás
      // (que además queda trabada, ver `globals.css`). El fondo oscuro y
      // desenfocado es la capa.
      className={`fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden overscroll-contain border-0 bg-ink/60 p-0 text-ink backdrop-blur-fondo open:flex ${ALINEACION[posicion]}`}
    >
      <div className={panel}>{children}</div>
    </div>
  );
}
