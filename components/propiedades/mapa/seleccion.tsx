"use client";

import { createContext, useContext, useMemo, useState } from "react";

// Lo que la lista y el mapa comparten: qué propiedad está RESALTADA (el mouse
// sobre su tarjeta o su pin) y cuál está ELEGIDA (clic en el pin, abre su
// tarjeta sobre el mapa). Diseño: "Catalogo 6b", modo results.
//
// Fuera de un proveedor (la home, las relacionadas de la ficha) el contexto
// no hace nada: la tarjeta no necesita saber si hay un mapa.

interface Seleccion {
  resaltada: number | null;
  elegida: number | null;
  resaltar: (id: number | null) => void;
  elegir: (id: number | null) => void;
}

const SIN_MAPA: Seleccion = {
  resaltada: null,
  elegida: null,
  resaltar: () => {},
  elegir: () => {},
};

const Contexto = createContext<Seleccion>(SIN_MAPA);

export function ProveedorDeSeleccion({ children }: { children: React.ReactNode }) {
  const [resaltada, resaltar] = useState<number | null>(null);
  const [elegida, elegir] = useState<number | null>(null);
  const valor = useMemo(() => ({ resaltada, elegida, resaltar, elegir }), [resaltada, elegida]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSeleccion(): Seleccion {
  return useContext(Contexto);
}
