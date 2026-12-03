"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Capa } from "@/components/ui/capa";
import { Icono360, IconoAnterior, IconoCerrar, IconoPlay, IconoSiguiente } from "@/components/ui/iconos";
import type { Photo } from "@/lib/domain";
import { embedDeVideo } from "@/lib/medios";

// Las fotos, el video y el recorrido 360° de la ficha. Diseño: "Propiedad 6b".
//
// - El video entra como PRIMER elemento de la galería (con la primera foto de
//   póster), no como una pestaña aparte.
// - "Recorrido 360°" aparece como botón solo si la propiedad lo tiene, y abre
//   el tour afuera: es de un tercero y cambia según la propiedad. El plano del
//   diseño no existe en la API: no se dibuja.
//
// Un solo DOM para todos los anchos. En mobile la foto principal es un
// carrusel con scroll-snap (se desliza con el dedo SIN JavaScript; el JS solo
// actualiza el contador); desde desktop ese mismo carrusel queda fijo en su
// primer elemento y es la celda grande de la grilla. Así la foto principal se
// pide una sola vez en cualquier ancho.
//
// La galería ampliada va en `Capa` (popover nativo): abre sin JavaScript
// desde cualquier foto, y su tira también es scroll-snap, así que sin JS se
// recorre igual. Con JS abre en la foto tocada, y se navega con flechas,
// teclado y miniaturas.

type Item = { tipo: "video"; poster: Photo | null } | { tipo: "foto"; foto: Photo };

// La foto grande mide 1400px: es la que se pide, nunca `thumbnailUrl` (400px,
// que no es un ancho permitido por Next).
const SIZES_PRINCIPAL = "(min-width: 1069px) 50vw, 100vw";
const SIZES_MINIATURA = "(min-width: 1069px) 25vw, 1px";

// Cuántas miniaturas acompañan a la principal en desktop, y la grilla que les
// toca: 4 → 2x2 a la derecha (la principal ocupa dos de cuatro columnas, el
// 2fr 1fr 1fr del diseño); 1 a 3 → una columna; ninguna → la principal sola.
const GRILLA = {
  4: "lg:grid-cols-4",
  2: "lg:grid-cols-3",
  1: "lg:grid-cols-3",
  0: "lg:grid-cols-1",
} as const;

export function Medios({
  fotos,
  titulo,
  videoUrl,
  tour360Url,
}: {
  fotos: Photo[];
  titulo: string;
  videoUrl: string | null;
  tour360Url: string | null;
}) {
  const ordenadas = [...fotos].sort((a, b) => a.sortOrder - b.sortOrder);
  const items: Item[] = [
    ...(videoUrl === null ? [] : [{ tipo: "video" as const, poster: ordenadas[0] ?? null }]),
    ...ordenadas.map((foto) => ({ tipo: "foto" as const, foto })),
  ];
  const hayVideo = videoUrl !== null;
  const total = items.length;

  const [medio, setMedio] = useState<"fotos" | "tour">("fotos");
  const [actual, setActual] = useState(0);
  const [ampliada, setAmpliada] = useState(0);
  const pedida = useRef(0);
  const idDeCapa = `${useId()}-galeria`;

  // El nombre de cada elemento, para los `alt` y el rótulo de la ampliada.
  const nombre = (i: number): string => {
    const item = items[i];
    if (item === undefined) return "";
    if (item.tipo === "video") return "Video de la propiedad";
    const n = hayVideo ? i : i + 1;
    return `Foto ${n} de ${ordenadas.length}`;
  };

  const miniaturas = items.slice(1, 5);
  const visibles = miniaturas.length >= 4 ? 4 : Math.min(miniaturas.length, 2);
  const restantes = total - 1 - visibles;

  const abrirEn = (i: number) => {
    pedida.current = i;
    setAmpliada(i);
  };

  const pestañas =
    tour360Url === null
      ? null
      : [
          { clave: "fotos" as const, corta: hayVideo ? "Fotos y video" : `Fotos (${ordenadas.length})`, larga: null },
          { clave: "tour" as const, corta: "360°", larga: "Recorrido 360°" },
        ];

  return (
    <section aria-label="Fotos de la propiedad" className="-mx-4 md:-mx-10 lg:mx-0">
      {medio === "tour" && tour360Url !== null ? (
        <Recorrido url={tour360Url} poster={ordenadas[1] ?? ordenadas[0] ?? null} />
      ) : total === 0 ? (
        // El worker de imágenes corre después de la carga: una propiedad
        // recién publicada puede no tener fotos todavía. No es un error.
        <div className="flex aspect-4/3 items-center justify-center bg-stone text-small text-ink-soft md:aspect-video lg:aspect-auto lg:h-130">
          Fotos en preparación
        </div>
      ) : (
        <div className={`relative lg:grid lg:h-130 lg:grid-rows-2 lg:gap-2 ${GRILLA[visibles as keyof typeof GRILLA]}`}>
          <div
            onScroll={(evento) => {
              const tira = evento.currentTarget;
              setActual(Math.round(tira.scrollLeft / tira.clientWidth));
            }}
            className={`sin-barra flex aspect-4/3 snap-x snap-mandatory overflow-x-auto bg-ink md:aspect-video lg:row-span-2 lg:aspect-auto lg:overflow-hidden ${
              visibles === 4 ? "lg:col-span-2" : visibles === 0 ? "" : "lg:col-span-2"
            }`}
          >
            {items.map((item, i) => (
              <button
                key={i}
                type="button"
                popoverTarget={idDeCapa}
                onClick={() => abrirEn(i)}
                aria-label={`Ver en grande: ${nombre(i)}`}
                // Desde desktop solo se ve la primera: las demás no se dibujan
                // para no pedir sus imágenes.
                className={`relative h-full w-full flex-none snap-center bg-stone ${i === 0 ? "" : "lg:hidden"}`}
              >
                <Vista item={item} alt={i === 0 ? titulo : nombre(i)} sizes={SIZES_PRINCIPAL} prioridad={i === 0} cargarDiferido={i > 1} />
                {item.tipo === "video" ? <PortadaDeVideo /> : null}
              </button>
            ))}
          </div>

          {total < 2 ? null : (
            <span className="absolute right-3 bottom-3 bg-ink/72 px-2.5 py-1.75 text-caption leading-none font-medium text-white tabular-nums lg:hidden">
              {actual + 1}/{total}
            </span>
          )}

          {miniaturas.slice(0, visibles).map((item, k) => {
            const i = k + 1;
            const ultima = k === visibles - 1;
            return (
              <button
                key={i}
                type="button"
                popoverTarget={idDeCapa}
                onClick={() => abrirEn(i)}
                aria-label={ultima && restantes > 0 ? `Ver todas las fotos (${total})` : `Ver en grande: ${nombre(i)}`}
                className={`relative hidden overflow-hidden bg-stone lg:block ${visibles === 1 ? "lg:row-span-2" : ""}`}
              >
                <Vista item={item} alt="" sizes={SIZES_MINIATURA} />
                {ultima && restantes > 0 ? (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-ink/55 text-white">
                    <span className="text-heading font-normal tabular-nums">+{restantes} fotos</span>
                    <span className="text-small font-medium underline">Ver todas</span>
                  </span>
                ) : item.tipo === "video" ? (
                  <PortadaDeVideo chica />
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {pestañas === null ? null : (
        <div className="sin-barra flex gap-2 overflow-x-auto border-b border-line bg-surface px-4 py-3 md:px-10 lg:border-0 lg:bg-transparent lg:px-0 lg:pt-3 lg:pb-0">
          {pestañas.map((p) => (
            <button
              key={p.clave}
              type="button"
              onClick={() => setMedio(p.clave)}
              aria-pressed={medio === p.clave}
              className="h-10 flex-none border border-line bg-surface px-3.5 text-small font-medium whitespace-nowrap hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white lg:h-10.5 lg:px-4"
            >
              {p.larga === null ? (
                p.corta
              ) : (
                <>
                  <span className="lg:hidden">{p.corta}</span>
                  <span className="hidden lg:inline">{p.larga}</span>
                </>
              )}
            </button>
          ))}
        </div>
      )}

      {total === 0 ? null : (
        <Ampliada
          id={idDeCapa}
          items={items}
          nombre={nombre}
          videoUrl={videoUrl}
          inicial={pedida}
          actual={ampliada}
          setActual={setAmpliada}
        />
      )}
    </section>
  );
}

function Vista({
  item,
  alt,
  sizes,
  prioridad = false,
  cargarDiferido = true,
  contener = false,
}: {
  item: Item;
  alt: string;
  sizes: string;
  prioridad?: boolean;
  cargarDiferido?: boolean;
  contener?: boolean;
}) {
  const foto = item.tipo === "video" ? item.poster : item.foto;
  if (foto === null) return null;
  return (
    <Image
      src={foto.url}
      alt={alt}
      fill
      sizes={sizes}
      priority={prioridad}
      loading={prioridad ? undefined : cargarDiferido ? "lazy" : "eager"}
      className={contener ? "object-contain" : "object-cover"}
    />
  );
}

function PortadaDeVideo({ chica = false }: { chica?: boolean }) {
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/35 text-ui font-medium text-white lg:gap-3.5 lg:text-body">
      <span
        className={`flex items-center justify-center rounded-full bg-white text-ink ${chica ? "size-12" : "size-17 lg:size-21"}`}
      >
        <IconoPlay className={chica ? "size-5" : "size-6.5 lg:size-7.5"} />
      </span>
      {chica ? null : (
        <>
          <span className="lg:hidden">Video</span>
          <span className="hidden lg:inline">Video de la propiedad</span>
        </>
      )}
    </span>
  );
}

function Recorrido({ url, poster }: { url: string; poster: Photo | null }) {
  return (
    <div className="relative aspect-4/3 bg-ink md:aspect-video lg:aspect-auto lg:h-130">
      {poster === null ? null : <Image src={poster.url} alt="" fill sizes="(min-width: 1069px) 80vw, 100vw" className="object-cover" />}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-ink/45 px-6 text-center text-white lg:gap-3.5">
        <Icono360 className="size-11 lg:size-14" />
        <p className="text-lead font-medium lg:text-title">Recorrido virtual 360°</p>
        <p className="hidden text-ui font-light lg:block">Recorré todos los ambientes como si estuvieras ahí.</p>
        {/* Afuera y en otra pestaña: el tour es de un tercero. */}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 flex h-11 items-center bg-white px-5 text-ui font-medium text-ink hover:bg-white/90 lg:mt-1.5 lg:h-12 lg:px-6"
        >
          Iniciar recorrido
        </a>
      </div>
    </div>
  );
}

// La galería ampliada: fondo oscuro a pantalla completa, una tira con
// scroll-snap (sin JS se desliza igual), flechas, teclado y miniaturas.
function Ampliada({
  id,
  items,
  nombre,
  videoUrl,
  inicial,
  actual,
  setActual,
}: {
  id: string;
  items: Item[];
  nombre: (i: number) => string;
  videoUrl: string | null;
  inicial: React.RefObject<number>;
  actual: number;
  setActual: (i: number) => void;
}) {
  const tira = useRef<HTMLDivElement>(null);
  const miniaturas = useRef<HTMLDivElement>(null);
  const [abierta, setAbierta] = useState(false);
  const [reproduciendo, setReproduciendo] = useState(false);
  const total = items.length;
  const embed = embedDeVideo(videoUrl);

  const ir = useCallback(
    (i: number, suave = true) => {
      const el = tira.current;
      if (el === null) return;
      const destino = (i + total) % total;
      el.scrollTo({ left: destino * el.clientWidth, behavior: suave ? "smooth" : "instant" });
      setActual(destino);
    },
    [total, setActual],
  );

  // Al abrir, salta (sin animación) a la foto que se tocó.
  const alCambiar = useCallback(
    (estado: boolean) => {
      setAbierta(estado);
      // La página de atrás no scrollea (ni muestra su barra) mientras la
      // galería ocupa la pantalla.
      document.documentElement.style.overflow = estado ? "hidden" : "";
      if (!estado) setReproduciendo(false);
      else requestAnimationFrame(() => ir(inicial.current, false));
    },
    [ir, inicial],
  );

  // Flechas del teclado mientras está abierta (Esc ya lo maneja el popover).
  useEffect(() => {
    if (!abierta) return;
    const tecla = (evento: KeyboardEvent) => {
      if (evento.key === "ArrowRight") ir(actual + 1);
      if (evento.key === "ArrowLeft") ir(actual - 1);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [abierta, actual, ir]);

  // La miniatura activa, siempre a la vista en su tira.
  useEffect(() => {
    const contenedor = miniaturas.current;
    const activa = contenedor?.children[actual] as HTMLElement | undefined;
    if (contenedor === null || activa === undefined) return;
    contenedor.scrollTo({ left: activa.offsetLeft - contenedor.clientWidth / 2 + activa.offsetWidth / 2, behavior: "smooth" });
  }, [actual]);

  // El video se corta al pasar a otra foto.
  const enVideo = items[actual]?.tipo === "video";
  const sonando = reproduciendo && enVideo;

  const flecha =
    "flex size-11 flex-none items-center justify-center rounded-full bg-white/14 text-white hover:bg-white/24 lg:size-13";

  return (
    <Capa id={id} etiqueta="Galería de fotos" rol="dialog" posicion="arriba" panel="flex h-dvh w-full flex-col bg-ink text-white" alCambiar={alCambiar}>
      <div className="flex h-14 flex-none items-center justify-between pr-1.5 pl-4 lg:h-16 lg:px-6">
        <p className="flex items-baseline gap-3 lg:gap-4">
          <span className="text-ui font-medium tabular-nums">
            {actual + 1} / {total}
          </span>
          <span className="text-caption text-white/70 lg:text-small">{nombre(actual)}</span>
        </p>
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          aria-label="Cerrar la galería"
          className="flex size-11 items-center justify-center text-white hover:text-white/70"
        >
          <IconoCerrar />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center gap-6 lg:px-6 lg:pb-5">
        <button type="button" onClick={() => ir(actual - 1)} aria-label="Anterior" className={`${flecha} absolute top-1/2 left-2 z-10 -translate-y-1/2 lg:static lg:translate-y-0`}>
          <IconoAnterior />
        </button>

        <div
          ref={tira}
          onScroll={(evento) => {
            const el = evento.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== actual) setActual(i);
          }}
          className="sin-barra flex h-full min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto"
        >
          {items.map((item, i) => (
            <div key={i} className="relative h-full w-full flex-none snap-center">
              {item.tipo === "video" && sonando && embed !== null ? (
                <iframe
                  src={embed}
                  title="Video de la propiedad"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <>
                  {/* Diferidas: con 30 fotos, la ampliada no puede pedirlas todas al abrir. */}
                  <Vista item={item} alt={nombre(i)} sizes="100vw" contener />
                  {item.tipo === "video" && videoUrl !== null ? (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Reproducir el video"
                      // Con JS y un video de YouTube o Vimeo, se reproduce acá
                      // mismo; si no, el link lo abre afuera.
                      onClick={(evento) => {
                        if (embed === null) return;
                        evento.preventDefault();
                        setReproduciendo(true);
                      }}
                      className="absolute top-1/2 left-1/2 flex size-19 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink hover:bg-white/90 lg:size-23"
                    >
                      <IconoPlay className="size-7 lg:size-8.5" />
                    </a>
                  ) : null}
                </>
              )}
            </div>
          ))}
        </div>

        <button type="button" onClick={() => ir(actual + 1)} aria-label="Siguiente" className={`${flecha} absolute top-1/2 right-2 z-10 -translate-y-1/2 lg:static lg:translate-y-0`}>
          <IconoSiguiente />
        </button>
      </div>

      <div ref={miniaturas} className="sin-barra flex flex-none gap-2 overflow-x-auto px-4 pt-3 pb-6 lg:px-6 lg:pt-0 lg:pb-5">
        {items.map((item, i) => (
          <button
            key={i}
            type="button"
            onClick={() => ir(i)}
            aria-label={nombre(i)}
            aria-current={i === actual ? "true" : undefined}
            className="relative h-13 w-18 flex-none border-2 border-transparent bg-white/10 opacity-55 hover:opacity-90 aria-[current=true]:border-white aria-[current=true]:opacity-100 lg:h-17.5 lg:w-26"
          >
            {/* Las miniaturas se piden recién con la galería abierta. */}
            {abierta ? <Vista item={item} alt="" sizes="104px" /> : null}
            {item.tipo === "video" ? (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/35">
                <IconoPlay className="size-4.5 text-white" />
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </Capa>
  );
}
