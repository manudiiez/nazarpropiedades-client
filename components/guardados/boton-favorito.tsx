"use client";

import { IconoCorazon } from "@/components/ui/iconos";
import { useFavoritos } from "./almacen";

// El corazón de una tarjeta. Guarda el id en este navegador (ver
// lib/guardados.ts). `aria-pressed` le dice al lector de pantalla si está
// guardada, que el relleno solo lo dice a la vista.
export function BotonFavorito({ id, titulo, className = "" }: { id: number; titulo: string; className?: string }) {
  const { esFavorito, alternar } = useFavoritos();
  const guardada = esFavorito(id);

  return (
    <button
      type="button"
      onClick={() => alternar(id)}
      aria-pressed={guardada}
      aria-label={guardada ? `Quitar de favoritos: ${titulo}` : `Guardar en favoritos: ${titulo}`}
      className={`flex size-11 items-center justify-center rounded-full bg-white/94 ${
        guardada ? "text-accent" : "text-ink"
      } hover:text-accent ${className}`}
    >
      <IconoCorazon lleno={guardada} className="size-5" />
    </button>
  );
}

// El "Guardar" de la ficha: con texto en desktop, solo el corazón en mobile.
export function BotonGuardarPropiedad({
  id,
  titulo,
  conTexto = false,
  className,
}: {
  id: number;
  titulo: string;
  conTexto?: boolean;
  className: string;
}) {
  const { esFavorito, alternar } = useFavoritos();
  const guardada = esFavorito(id);

  return (
    <button
      type="button"
      onClick={() => alternar(id)}
      aria-pressed={guardada}
      aria-label={conTexto ? undefined : guardada ? `Quitar de favoritos: ${titulo}` : `Guardar en favoritos: ${titulo}`}
      className={className}
    >
      <IconoCorazon lleno={guardada} className={`${conTexto ? "size-4" : "size-5"} ${guardada ? "text-accent" : ""}`} />
      {conTexto ? (guardada ? "Guardada" : "Guardar") : null}
    </button>
  );
}
