"use client";

import { useSyncExternalStore } from "react";
import {
  CLAVE_BUSQUEDAS,
  CLAVE_FAVORITOS,
  alternarFavorito,
  guardarBusqueda,
  leerBusquedas,
  leerFavoritos,
  quitarBusqueda,
  type BusquedaGuardada,
} from "@/lib/guardados";

// Favoritos y búsquedas guardadas en localStorage, compartidos por todos los
// componentes de la página (el corazón de cada tarjeta, el contador del header,
// el panel) y entre pestañas (evento `storage`).
//
// `useSyncExternalStore` con un snapshot de servidor vacío: el HTML sale sin
// favoritos (el servidor no puede saberlos) y el cliente los pinta al
// hidratar, sin error de hidratación.

const EVENTO = "nazar:guardados";

function suscribir(avisar: () => void): () => void {
  window.addEventListener("storage", avisar);
  window.addEventListener(EVENTO, avisar);
  return () => {
    window.removeEventListener("storage", avisar);
    window.removeEventListener(EVENTO, avisar);
  };
}

// localStorage puede no existir o tirar (modo privado de algunos navegadores,
// cuota llena): se degrada a "no hay nada guardado".
function leer(clave: string): string | null {
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: unknown): void {
  try {
    window.localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin espacio o sin permiso: el cambio no persiste, la página sigue.
  }
  window.dispatchEvent(new Event(EVENTO));
}

// El snapshot tiene que ser estable entre llamadas si no cambió: se cachea por
// el string crudo, no por el array parseado.
function memo<T>(leerValor: (crudo: string | null) => T) {
  let ultimoCrudo: string | null | undefined;
  let ultimo: T;
  return (crudo: string | null): T => {
    if (crudo !== ultimoCrudo) {
      ultimoCrudo = crudo;
      ultimo = leerValor(crudo);
    }
    return ultimo;
  };
}

const favoritosDe = memo(leerFavoritos);
const busquedasDe = memo(leerBusquedas);
const SIN_FAVORITOS: number[] = [];
const SIN_BUSQUEDAS: BusquedaGuardada[] = [];

export function useFavoritos() {
  const favoritos = useSyncExternalStore(
    suscribir,
    () => favoritosDe(leer(CLAVE_FAVORITOS)),
    () => SIN_FAVORITOS,
  );
  return {
    favoritos,
    esFavorito: (id: number) => favoritos.includes(id),
    alternar: (id: number) =>
      escribir(CLAVE_FAVORITOS, alternarFavorito(favoritosDe(leer(CLAVE_FAVORITOS)), id)),
  };
}

export function useBusquedasGuardadas() {
  const busquedas = useSyncExternalStore(
    suscribir,
    () => busquedasDe(leer(CLAVE_BUSQUEDAS)),
    () => SIN_BUSQUEDAS,
  );
  return {
    busquedas,
    guardar: (busqueda: BusquedaGuardada) =>
      escribir(CLAVE_BUSQUEDAS, guardarBusqueda(busquedasDe(leer(CLAVE_BUSQUEDAS)), busqueda)),
    quitar: (url: string) =>
      escribir(CLAVE_BUSQUEDAS, quitarBusqueda(busquedasDe(leer(CLAVE_BUSQUEDAS)), url)),
  };
}
