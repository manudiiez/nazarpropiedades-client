"use client";

import { useEffect, useRef } from "react";

// Lo que JavaScript le agrega al formulario de filtros, sin que nada dependa
// de esto (sin JS, cada desplegable tiene su "Aplicar" y el formulario se
// envía igual):
//
// - Los controles con `data-envio-automatico` (Venta | Alquiler, el orden)
//   aplican el filtro apenas cambian.
// - Los desplegables (`<details data-desplegable>`) se comportan como menús:
//   abrir uno cierra los otros, y un clic afuera o Esc lo cierra (ese clic no
//   activa nada más).
//
// Se monta adentro del `<form>` y lo encuentra subiendo por el DOM.
export function MejorasDelFiltro() {
  const ancla = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const form = ancla.current?.closest("form");
    if (!form) return;

    const desplegables = () => [...form.querySelectorAll<HTMLDetailsElement>("details[data-desplegable]")];
    const cerrar = (salvo?: Element) =>
      desplegables().forEach((d) => {
        if (d !== salvo) d.open = false;
      });

    const alCambiar = (evento: Event) => {
      const control = evento.target as HTMLElement;
      if (control.hasAttribute("data-envio-automatico")) form.requestSubmit();
    };
    // `toggle` no burbujea: se escucha en captura.
    const alAbrir = (evento: Event) => {
      const d = evento.target as HTMLDetailsElement;
      if (d.matches("details[data-desplegable]") && d.open) cerrar(d);
    };
    // Un clic afuera de un desplegable abierto SOLO lo cierra: se corta en la
    // fase de captura para que no active lo que hay debajo (un link, una
    // tarjeta). Recién el clic siguiente interactúa con la página.
    const alClic = (evento: MouseEvent) => {
      const abierto = desplegables().find((d) => d.open);
      if (!abierto || abierto.contains(evento.target as Node)) return;
      // Pasar de un desplegable a otro abre el nuevo de una (el `toggle`
      // cierra el anterior): no se gasta un clic en cerrar.
      if ((evento.target as Element).closest?.("details[data-desplegable] > summary")) return;
      abierto.open = false;
      evento.preventDefault();
      evento.stopPropagation();
    };
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      const abierto = desplegables().find((d) => d.open);
      if (!abierto) return;
      abierto.open = false;
      abierto.querySelector("summary")?.focus();
    };

    form.addEventListener("change", alCambiar);
    form.addEventListener("toggle", alAbrir, true);
    document.addEventListener("click", alClic, true);
    document.addEventListener("keydown", alTecla);
    return () => {
      form.removeEventListener("change", alCambiar);
      form.removeEventListener("toggle", alAbrir, true);
      document.removeEventListener("click", alClic, true);
      document.removeEventListener("keydown", alTecla);
    };
  }, []);

  return <span ref={ancla} hidden />;
}
