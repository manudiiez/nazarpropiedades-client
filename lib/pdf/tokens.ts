// Los tokens del sitio para el PDF. react-pdf no lee CSS, así que no puede
// usar las variables de `app/globals.css`: estos son los MISMOS valores,
// copiados. Si un token cambia en globals.css, cambia acá.
//
// Las medidas van en puntos (1pt = 1/72 in). El diseño del PDF (Claude Design,
// "PDF de la propiedad") está en px de A4 a 96 dpi: un px del diseño son 0,75pt.

export const COLOR = {
  ink: "#1a1a1a",
  inkSoft: "#5e5a54",
  muted: "#6b6b6b",
  canvas: "#f3f0eb",
  surface: "#ffffff",
  line: "#e3ddd3",
  lineSoft: "#efeae2",
  stone: "#ddd6ca",
  white: "#ffffff",
} as const;

const px = (valor: number) => valor * 0.75;

// Los roles de `--text-*` que usa el PDF, en pt.
export const TEXTO = {
  micro: px(12),
  caption: px(13),
  small: px(14),
  ui: px(15),
  titleSm: px(20),
  title: px(22),
  heading: px(30),
  display: px(44),
} as const;

export const TRACKING_WIDEST = 0.08; // em: rótulos en mayúscula

export { px };
