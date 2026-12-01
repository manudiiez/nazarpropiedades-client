import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { esProduccion } from "@/lib/config";

// Página interna para verificar el design system a ojo: colores, tipografía,
// espaciados y sombras tal como los define `app/globals.css`.
//
// No existe en producción: `APP_ENV` es variable de runtime (la misma imagen
// sirve staging y producción), así que el chequeo va por request, después de
// `connection()`, y dentro de un `<Suspense>` para que la cáscara se pueda
// prerenderizar. Fuera de producción tampoco se indexa.
//
// Las clases van escritas enteras (`bg-ink`, no `bg-${color}`): Tailwind
// encuentra las clases leyendo el código, y una clase armada en runtime no la
// genera.

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const COLORES = [
  { token: "ink", clase: "bg-ink", uso: "Texto principal, botón oscuro" },
  { token: "ink-soft", clase: "bg-ink-soft", uso: "Párrafos, bajadas" },
  { token: "muted", clase: "bg-muted", uso: "Metadatos, leyendas" },
  { token: "canvas", clase: "bg-canvas", uso: "Fondo de página" },
  { token: "surface", clase: "bg-surface", uso: "Tarjetas, paneles, inputs" },
  { token: "line", clase: "bg-line", uso: "Bordes de inputs, separadores" },
  { token: "line-soft", clase: "bg-line-soft", uso: "Divisores dentro de tarjetas" },
  { token: "line-strong", clase: "bg-line-strong", uso: "Borde punteado, subrayado" },
  { token: "stone", clase: "bg-stone", uso: "Foto sin cargar" },
  { token: "accent", clase: "bg-accent", uso: "Acción principal, badges" },
  { token: "whatsapp", clase: "bg-whatsapp", uso: "Botón de WhatsApp" },
  { token: "warning", clase: "bg-warning", uso: "Avisos" },
] as const;

const TAMAÑOS = [
  { token: "display-lg", clase: "text-display-lg font-light tracking-tight", px: 56 },
  { token: "display", clase: "text-display font-light", px: 44 },
  { token: "display-sm", clase: "text-display-sm font-light", px: 40 },
  { token: "heading-lg", clase: "text-heading-lg font-light", px: 36 },
  { token: "heading", clase: "text-heading font-light", px: 30 },
  { token: "heading-sm", clase: "text-heading-sm font-light", px: 26 },
  { token: "title-lg", clase: "text-title-lg font-medium", px: 24 },
  { token: "title", clase: "text-title font-medium", px: 22 },
  { token: "title-sm", clase: "text-title-sm", px: 20 },
  { token: "lead", clase: "text-lead", px: 18 },
  { token: "body-lg", clase: "text-body-lg", px: 17 },
  { token: "body", clase: "text-body", px: 16 },
  { token: "ui", clase: "text-ui", px: 15 },
  { token: "small", clase: "text-small", px: 14 },
  { token: "caption", clase: "text-caption", px: 13 },
  { token: "micro", clase: "text-micro", px: 12 },
] as const;

const PESOS = [
  { token: "light · 300", clase: "font-light" },
  { token: "normal · 400", clase: "font-normal" },
  { token: "medium · 500", clase: "font-medium" },
] as const;

const ESPACIOS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 20, 28] as const;
// Mismas clases que `ESPACIOS`, escritas enteras para que Tailwind las genere.
const ANCHO_DE_ESPACIO: Record<(typeof ESPACIOS)[number], string> = {
  1: "w-1",
  2: "w-2",
  3: "w-3",
  4: "w-4",
  5: "w-5",
  6: "w-6",
  8: "w-8",
  10: "w-10",
  12: "w-12",
  14: "w-14",
  20: "w-20",
  28: "w-28",
};

const SOMBRAS = [
  { token: "card", clase: "shadow-card" },
  { token: "float", clase: "shadow-float" },
  { token: "popover", clase: "shadow-popover" },
  { token: "modal", clase: "shadow-modal" },
  { token: "drawer", clase: "shadow-drawer" },
  { token: "bar", clase: "shadow-bar" },
] as const;

export default function Styleguide() {
  return (
    <Suspense fallback={null}>
      <Guia />
    </Suspense>
  );
}

async function Guia() {
  await connection();
  if (esProduccion()) notFound();

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-14 px-4 py-12 lg:px-20">
      <header className="flex flex-col gap-2">
        <h1 className="text-heading-lg font-light lg:text-display-lg lg:tracking-tight">
          Design system
        </h1>
        <p className="max-w-prose text-ui text-ink-soft lg:text-lead">
          Dirección 6b “Piedra y luz”. Todo valor visual del sitio sale de acá; los
          tokens viven en <code className="font-mono text-small">app/globals.css</code>.
        </p>
        <p className="text-caption text-muted">
          Breakpoints: base ≤734px · md ≥735px · lg ≥1069px · xl ≥1441px —{" "}
          <span className="font-medium text-ink">
            <span className="md:hidden">ahora: base</span>
            <span className="hidden md:inline lg:hidden">ahora: md</span>
            <span className="hidden lg:inline xl:hidden">ahora: lg</span>
            <span className="hidden xl:inline">ahora: xl</span>
          </span>
        </p>
      </header>

      <Seccion titulo="Colores">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {COLORES.map((c) => (
            <li key={c.token} className="flex flex-col bg-surface">
              <span className={`h-20 border-b border-line-soft ${c.clase}`} />
              <span className="flex flex-col gap-0.5 p-3">
                <span className="text-ui font-medium">{c.token}</span>
                <span className="text-caption text-muted">{c.uso}</span>
              </span>
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Tipografía · Jost">
        <ul className="flex flex-col divide-y divide-line-soft bg-surface">
          {TAMAÑOS.map((t) => (
            <li key={t.token} className="flex flex-col gap-1 px-4 py-3 md:flex-row md:items-baseline md:gap-6">
              <span className="w-32 shrink-0 text-caption text-muted">
                {t.token} · {t.px}px
              </span>
              <span className={t.clase}>Tu próxima propiedad en Mendoza</span>
            </li>
          ))}
        </ul>
        <ul className="flex flex-wrap gap-6 bg-surface p-4">
          {PESOS.map((p) => (
            <li key={p.token} className={`text-title ${p.clase}`}>
              {p.token}
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Espaciado (escala de 4px)">
        <ul className="flex flex-col gap-2 bg-surface p-4">
          {ESPACIOS.map((n) => (
            <li key={n} className="flex items-center gap-4">
              <span className="w-12 text-caption text-muted">{n * 4}px</span>
              <span className={`h-3 bg-accent ${ANCHO_DE_ESPACIO[n]}`} />
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Sombras">
        <ul className="grid grid-cols-2 gap-6 md:grid-cols-3">
          {SOMBRAS.map((s) => (
            <li key={s.token} className={`flex h-24 items-end bg-surface p-3 text-ui ${s.clase}`}>
              {s.token}
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Controles">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="h-13.5 bg-accent px-8 text-body font-medium tracking-wider text-white hover:bg-accent/90">
            Buscar
          </button>
          <button type="button" className="h-13.5 bg-ink px-7 text-body font-medium tracking-wide text-white hover:bg-ink/85">
            Pedir tasación
          </button>
          <button type="button" className="h-11 border border-ink px-5 text-body">
            Alquilar
          </button>
          <a href="#" className="flex h-10 items-center rounded-full bg-surface px-3.5 text-ui hover:text-accent">
            Casas en Chacras
          </a>
          <span className="bg-accent px-2.5 py-1 text-caption font-medium text-white">Nuevo</span>
          <span className="bg-ink/72 px-2 py-1 text-caption text-white">12 fotos</span>
        </div>
        <label className="flex max-w-narrow flex-col gap-1 text-small text-ink-soft">
          Barrio, zona o código
          <input className="h-13.5 border border-line bg-surface px-3.5 text-body text-ink" placeholder="Chacras de Coria" />
        </label>
      </Seccion>
    </main>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-heading font-light lg:text-display">{titulo}</h2>
      {children}
    </section>
  );
}
