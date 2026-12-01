"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { cargarPagina } from "@/lib/actions/listado";
import type { ListingSummary } from "@/lib/domain";
import { formatearEntero } from "@/lib/format";
import { useSeleccion } from "./mapa/seleccion";
import { TarjetaDePropiedad } from "./tarjeta-de-propiedad";

// La grilla de resultados con "Cargar más": suma la página siguiente debajo,
// sin recargar. Decisión del issue #56 (el diseño lo pide así).
//
// Sin JavaScript el botón es un link a `?pagina=N+1`, que es una página
// propia del listado: funciona igual, solo que reemplaza en vez de sumar. Con
// JavaScript, el clic pide la página con una Server Action (que valida y lee
// con el caché de siempre) y la agrega. La URL no cambia: recargar vuelve a la
// primera página, que es lo esperable en una lista que se fue estirando.
//
// La grilla es una `<ul>` de verdad: un lector de pantalla anuncia cuántas
// hay y se puede saltar el bloque. Al sumar, se anuncia cuántas llegaron y el
// foco pasa a la primera nueva, así quien navega con teclado no vuelve a
// recorrer las que ya vio.

export function Resultados({
  iniciales,
  query,
  pagina,
  tamaño,
  total,
  totalPages,
  urlSiguiente,
}: {
  iniciales: ListingSummary[];
  // La query del listado sin `pagina`, para pedir las siguientes.
  query: string;
  // La página que vino en la URL (1 casi siempre).
  pagina: number;
  tamaño: number;
  total: number;
  totalPages: number;
  // El link sin JavaScript.
  urlSiguiente: string;
}) {
  const [items, setItems] = useState(iniciales);
  const [ultima, setUltima] = useState(pagina);
  const [falla, setFalla] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [cargando, empezar] = useTransition();
  const lista = useRef<HTMLUListElement>(null);
  const { resaltada, resaltar } = useSeleccion();

  const desde = (pagina - 1) * tamaño + 1;
  const hasta = desde + items.length - 1;
  const quedan = ultima < totalPages;

  const cargarMas = (evento: React.MouseEvent) => {
    evento.preventDefault();
    if (cargando) return;
    setFalla(null);
    const primeraNueva = items.length;
    empezar(async () => {
      const resultado = await cargarPagina(query, ultima + 1);
      if (!resultado.ok) {
        setFalla(resultado.mensaje);
        return;
      }
      setItems((previos) => {
        // Una propiedad publicada entre un pedido y otro corre la paginación:
        // se evita mostrar dos veces la misma.
        const vistas = new Set(previos.map((p) => p.id));
        return [...previos, ...resultado.items.filter((p) => !vistas.has(p.id))];
      });
      setUltima(ultima + 1);
      setAviso(`Se cargaron ${resultado.items.length} propiedades más.`);
      requestAnimationFrame(() => {
        lista.current?.children[primeraNueva]?.querySelector("a")?.focus();
      });
    });
  };

  return (
    <div className="flex flex-col">
      {/* Con el mapa al costado (`data-vista="mapa"` en VistaDeResultados)
          la lista tiene el 60% del ancho: dos columnas. */}
      <ul
        ref={lista}
        className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4 lg:group-data-[vista=mapa]/vista:grid-cols-2"
      >
        {items.map((listing) => (
          <li
            key={listing.id}
            // El mouse sobre la tarjeta resalta su pin, y al revés.
            onMouseEnter={() => resaltar(listing.id)}
            onMouseLeave={() => resaltar(null)}
            className={resaltada === listing.id ? "outline-1 outline-ink" : ""}
          >
            <TarjetaDePropiedad listing={listing} />
          </li>
        ))}
      </ul>

      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>

      <div className="flex flex-col items-center gap-3 pt-8">
        <p className="text-small text-muted tabular-nums">
          {pagina === 1
            ? `Mostrando ${formatearEntero(hasta)} de ${formatearEntero(total)}`
            : `Mostrando ${formatearEntero(desde)} a ${formatearEntero(hasta)} de ${formatearEntero(total)}`}
        </p>
        <div
          className="h-1 w-50 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-label="Propiedades vistas"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={hasta}
        >
          {/* El ancho es un dato, no un estilo: no tiene token. */}
          <div className="h-full bg-ink" style={{ width: `${Math.min(100, (hasta / Math.max(total, 1)) * 100)}%` }} />
        </div>
        {falla === null ? null : <p className="text-small text-ink">{falla}</p>}
        {quedan ? (
          <Link
            href={urlSiguiente}
            onClick={cargarMas}
            aria-disabled={cargando}
            className="mt-1 flex h-12 w-full items-center justify-center border border-ink bg-surface px-6 text-body font-medium hover:bg-ink hover:text-white aria-disabled:opacity-60 md:w-auto"
          >
            {cargando ? "Cargando…" : falla === null ? "Cargar más" : "Reintentar"}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
