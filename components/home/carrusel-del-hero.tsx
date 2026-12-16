"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { FotoDelHero } from "@/lib/contenido/home";

// El fondo del hero: fotos que se funden cada 5 segundos con un acercamiento
// lento (Ken Burns), una leyenda con lo que se ve y una barra por foto que
// marca el tiempo y deja saltar a cualquiera.
//
// Sin JavaScript queda la primera foto, quieta: el HTML del servidor ya la
// trae visible. Con `prefers-reduced-motion` no hay acercamiento (lo corta el
// CSS global) ni cambio automático: el visitante elige con las barras.
//
// Las duraciones están atadas a los tokens de `globals.css`:
// `--animate-progress` dura INTERVALO y `--animate-ken-burns-*` dura
// INTERVALO + el fundido. Si se cambia uno, se cambian los dos.
const INTERVALO = 5000;

export function CarruselDelHero({
  fotos,
  leyenda,
}: {
  fotos: readonly FotoDelHero[];
  // Dónde va la leyenda: arriba a la izquierda en mobile, arriba a la derecha
  // en desktop (el panel de búsqueda ocupa abajo a la izquierda).
  leyenda: string;
}) {
  const [actual, setActual] = useState(0);
  // Una clave por foto que cambia cada vez que esa foto entra: así React
  // vuelve a montar su capa y la animación arranca de cero.
  const [vueltas, setVueltas] = useState(() => fotos.map(() => 0));
  const [quieto, setQuieto] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    const actualizar = () => setQuieto(consulta.matches);
    actualizar();
    consulta.addEventListener("change", actualizar);
    return () => consulta.removeEventListener("change", actualizar);
  }, []);

  const ir = (destino: number) => {
    setActual(destino);
    setVueltas((previas) => previas.map((v, i) => (i === destino ? v + 1 : v)));
  };

  useEffect(() => {
    if (quieto || fotos.length < 2) return;
    const temporizador = setTimeout(() => ir((actual + 1) % fotos.length), INTERVALO);
    return () => clearTimeout(temporizador);
    // `vueltas[actual]` reinicia la cuenta cuando se vuelve a elegir la misma.
  }, [actual, vueltas[actual], quieto, fotos.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="absolute inset-0 overflow-hidden bg-stone">
      {fotos.map((foto, i) => (
        <div
          key={foto.src}
          aria-hidden={i !== actual}
          className={`absolute inset-0 transition-opacity duration-1600 ease-out ${
            i === actual ? "z-2 opacity-100" : "z-1 opacity-0"
          }`}
        >
          <div
            key={vueltas[i]}
            className={`absolute inset-0 will-change-transform ${
              i % 2 === 0 ? "animate-ken-burns-in" : "animate-ken-burns-out"
            }`}
          >
            <Image
              src={foto.src}
              alt={foto.leyenda}
              fill
              sizes="100vw"
              priority={i === 0}
              // TODO: fotos propias en `public/` (ver lib/contenido/home.ts).
              unoptimized
              className="object-cover"
            />
          </div>
        </div>
      ))}

      {/* Oscurece la parte de abajo para que el texto blanco se lea. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-3 h-9/20 bg-linear-to-b from-transparent to-ink/38" />

      <div className={`absolute z-4 flex flex-col gap-3 text-white ${leyenda}`}>
        <p className="text-small font-medium tracking-wider text-shadow-photo" aria-live={quieto ? "polite" : "off"}>
          {fotos[actual]?.leyenda}
        </p>
        <div className="flex gap-1.5">
          {fotos.map((foto, i) => (
            <button
              key={foto.src}
              type="button"
              onClick={() => ir(i)}
              aria-label={`Ver imagen ${i + 1}: ${foto.leyenda}`}
              aria-current={i === actual}
              className="flex h-4 w-9 cursor-pointer items-center"
            >
              <span className="relative block h-0.5 w-full overflow-hidden bg-white/40">
                <span
                  key={i === actual ? `activa-${vueltas[i]}` : "inactiva"}
                  className={`absolute inset-0 origin-left bg-white ${
                    i === actual
                      ? quieto
                        ? "scale-x-100"
                        : "animate-progress"
                      : i < actual
                        ? "scale-x-100"
                        : "scale-x-0"
                  }`}
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
