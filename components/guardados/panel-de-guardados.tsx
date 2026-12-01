"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { BOTON, FONDO_DE_PANEL } from "@/components/ui/estilos";
import { IconoCerrar, IconoCorazon } from "@/components/ui/iconos";
import { propiedadesPorIds } from "@/lib/actions/listado";
import type { ListingSummary } from "@/lib/domain";
import {
  partesDelPrecio,
  textoDeUbicacion,
  tituloDePropiedad,
  urlDePropiedad,
} from "@/lib/format";
import { useBusquedasGuardadas, useFavoritos } from "./almacen";

// El corazón del header y el panel lateral con lo guardado en este navegador:
// favoritos y búsquedas guardadas. Diseño: "Catalogo 6b", modos favs/favsEmpty.
//
// El panel es un `popover` nativo: abre con el botón, cierra con Esc, con un
// clic afuera o con la ✕, y va en la capa superior sin pelear con z-index.
// Las propiedades se piden recién al abrirlo (una Server Action con los ids):
// el header está en todas las páginas y no tiene por qué leer nada si nadie
// abre el panel.

const ID = "panel-de-guardados";

export function BotonGuardados() {
  const { favoritos } = useFavoritos();
  const { busquedas } = useBusquedasGuardadas();
  const cantidad = favoritos.length + busquedas.length;

  return (
    <>
      <button
        type="button"
        popoverTarget={ID}
        aria-label={cantidad === 0 ? "Guardados" : `Guardados: ${cantidad}`}
        className="relative flex size-11 items-center justify-center hover:text-accent lg:border lg:border-line lg:bg-surface"
      >
        <IconoCorazon className="size-5.5 lg:size-5" />
        {cantidad === 0 ? null : (
          <span className="absolute top-1 right-0.5 min-w-4.5 bg-accent px-1 text-center text-micro leading-4.5 font-medium text-white lg:-top-1.5 lg:-right-1.5 lg:min-w-5 lg:leading-5">
            {cantidad}
          </span>
        )}
      </button>
      <Panel />
    </>
  );
}

function Panel() {
  const panel = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const elemento = panel.current;
    if (elemento === null) return;
    const alCambiar = (evento: Event) =>
      setAbierto((evento as ToggleEvent).newState === "open");
    elemento.addEventListener("toggle", alCambiar);
    return () => elemento.removeEventListener("toggle", alCambiar);
  }, []);

  const cerrar = () => panel.current?.hidePopover();

  return (
    <div
      ref={panel}
      id={ID}
      popover="auto"
      aria-labelledby={`${ID}-titulo`}
      // El popover trae márgenes y borde del navegador: se resetean y se pega
      // a la derecha, a toda la altura. En mobile ocupa todo el ancho.
      className={`fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-110 flex-col border-0 bg-surface p-0 text-ink shadow-drawer open:flex ${FONDO_DE_PANEL}`}
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-5">
        <h2 id={`${ID}-titulo`} className="text-title-sm font-medium">
          Guardados
        </h2>
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar"
          className="flex size-11 items-center justify-center bg-canvas hover:text-accent"
        >
          <IconoCerrar className="size-4.5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-6 py-4">
        {abierto ? <Favoritos alCerrar={cerrar} /> : null}
        <Busquedas alCerrar={cerrar} />
      </div>

      <p className="border-t border-line px-6 py-4 text-center text-caption text-muted">
        Se guardan en este dispositivo, sin crear cuenta.
      </p>
    </div>
  );
}

function Favoritos({ alCerrar }: { alCerrar: () => void }) {
  const { favoritos, alternar } = useFavoritos();
  const [propiedades, setPropiedades] = useState<ListingSummary[] | null>(null);
  const [, empezar] = useTransition();
  const clave = favoritos.join(",");

  useEffect(() => {
    if (favoritos.length === 0) return;
    empezar(async () => setPropiedades(await propiedadesPorIds(favoritos)));
    // `clave` resume `favoritos`: se vuelve a pedir solo si cambió la lista.
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lo que se quitó se saca al instante, sin esperar otra lectura.
  const visibles = (propiedades ?? []).filter((p) => favoritos.includes(p.id));

  if (favoritos.length === 0) {
    return (
      <section aria-label="Favoritos" className="flex flex-col items-center gap-3.5 py-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-canvas text-muted">
          <IconoCorazon className="size-7" />
        </span>
        <h3 className="text-lead font-medium">Todavía no guardaste propiedades</h3>
        <p className="max-w-75 text-ui text-muted">
          Tocá el corazón de cualquier propiedad para guardarla acá.
        </p>
        <Link href="/propiedades" onClick={alCerrar} className={`${BOTON.principal} mt-2`}>
          Explorar propiedades
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="favoritos-titulo" className="flex flex-col">
      <h3 id="favoritos-titulo" className="text-body font-medium">
        Favoritos <span className="font-normal text-muted tabular-nums">({favoritos.length})</span>
      </h3>
      {propiedades === null ? (
        <p className="py-4 text-ui text-muted">Cargando…</p>
      ) : visibles.length === 0 ? (
        <p className="py-4 text-ui text-muted">Las propiedades que guardaste ya no están publicadas.</p>
      ) : (
        <ul className="flex flex-col">
          {visibles.map((propiedad) => {
            const titulo = tituloDePropiedad(propiedad);
            const { precio, periodo } = partesDelPrecio(propiedad.price, propiedad.condition);
            return (
              <li key={propiedad.id} className="flex gap-3.5 border-b border-line py-4">
                <div className="relative h-21 w-28 flex-none bg-stone">
                  {propiedad.coverPhoto === null ? null : (
                    <Image src={propiedad.coverPhoto.url} alt="" fill sizes="112px" className="object-cover" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-body-lg font-medium tabular-nums">
                    {precio}
                    {periodo === null ? null : <span className="text-small font-normal text-muted"> {periodo}</span>}
                  </span>
                  <Link href={urlDePropiedad(propiedad)} onClick={alCerrar} className="text-small leading-snug font-medium hover:text-accent">
                    {titulo}
                  </Link>
                  <span className="text-caption text-muted">
                    {textoDeUbicacion(propiedad.location) || propiedad.location.fullAddress}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => alternar(propiedad.id)}
                  aria-label={`Quitar de favoritos: ${titulo}`}
                  className="flex size-9 flex-none items-center justify-center text-accent"
                >
                  <IconoCorazon lleno className="size-5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Busquedas({ alCerrar }: { alCerrar: () => void }) {
  const { busquedas, quitar } = useBusquedasGuardadas();

  return (
    <section aria-labelledby="busquedas-titulo" className="flex flex-col">
      <h3 id="busquedas-titulo" className="text-body font-medium">
        Búsquedas guardadas{" "}
        <span className="font-normal text-muted tabular-nums">({busquedas.length})</span>
      </h3>
      {busquedas.length === 0 ? (
        <p className="py-3 text-ui text-muted">
          En el listado, “Guardar búsqueda” deja los filtros acá para volver con un clic.
        </p>
      ) : (
        <ul className="flex flex-col">
          {busquedas.map((busqueda) => (
            <li key={busqueda.url} className="flex items-start gap-3 border-b border-line py-3.5">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link href={busqueda.url} onClick={alCerrar} className="text-ui font-medium hover:text-accent">
                  {busqueda.titulo}
                </Link>
                {busqueda.resumen.length === 0 ? null : (
                  <span className="text-caption text-muted">{busqueda.resumen.join(" · ")}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => quitar(busqueda.url)}
                aria-label={`Quitar la búsqueda ${busqueda.titulo}`}
                className="flex size-9 flex-none items-center justify-center text-muted hover:text-accent"
              >
                <IconoCerrar className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
