// Las clases de los controles que se repiten en todas las páginas. Viven acá
// para que "el botón rojo" sea uno solo: si cada sección escribe el suyo,
// terminan con alturas y tracking distintos.
//
// No se pisan clases de una variante desde afuera (`${BOTON.oscuro} h-11`): dos
// utilidades de la misma propiedad en un elemento las resuelve el orden en que
// Tailwind las emite, no el orden en el string. Si hace falta otra medida, es
// otra variante.
//
// Son strings y no componentes porque el mismo estilo va en un `<button>`, un
// `<a>` o un `<Link>`, y envolver los tres solo para pasar clases no suma.

// Sin tamaño ni peso: cada variante pone los suyos (ver arriba).
const BASE = "inline-flex items-center justify-center transition-colors disabled:opacity-60";

export const BOTON = {
  // Acción principal: Buscar, Enviar.
  principal: `${BASE} h-13.5 bg-accent px-8 text-body font-medium tracking-wider text-white hover:bg-accent/90`,
  // La versión de 44px del principal: "Aplicar" en los desplegables.
  principalCompacto: `${BASE} h-11 bg-accent px-5 text-ui font-medium tracking-wide text-white hover:bg-accent/90`,
  // Acción secundaria fuerte: Pedir tasación.
  oscuro: `${BASE} h-13.5 bg-ink px-7 text-body font-medium tracking-wide text-white hover:bg-ink/85`,
  // La versión de 44px del oscuro: WhatsApp en el header.
  oscuroCompacto: `${BASE} h-11 bg-ink px-5 text-ui font-normal tracking-wide text-white hover:bg-ink/85`,
  // Botón de borde: Reintentar, Ir al inicio.
  contorno: `${BASE} h-11 border border-ink px-5 text-body hover:bg-ink hover:text-white`,
  // Círculo de 44px con un ícono adentro: las redes del footer.
  icono: `${BASE} size-11 rounded-full border border-line-strong text-ink hover:border-ink hover:bg-ink hover:text-white`,
} as const;

// Un link de texto subrayado ("Ver las 127").
export const LINK = "underline underline-offset-5 decoration-line-strong hover:text-accent hover:decoration-accent";

// Campos de formulario: borde cálido, sin radio, 54px de alto.
export const CAMPO =
  "h-13.5 w-full min-w-0 border border-line bg-surface px-3.5 text-body text-ink placeholder:text-muted";


// El `<textarea>` de un formulario: el mismo campo, con alto libre.
export const AREA_DE_TEXTO =
  "w-full min-w-0 resize-none border border-line bg-surface px-3.5 py-2.5 text-body leading-normal text-ink placeholder:text-muted";
