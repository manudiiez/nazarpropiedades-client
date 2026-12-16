// El equipo de la inmobiliaria: contenido editorial, se muestra en
// /propietarios y /contacto (`components/equipo.tsx`).

export interface Integrante {
  nombre: string;
  // Explícitas: con apellidos compuestos no hay regla que las adivine.
  iniciales: string;
  rol: string;
}

// El equipo que atiende a los propietarios. Va sin foto hasta que haya fotos
// propias: una foto de stock con un nombre real es justo lo que no se inventa.
// TODO: fotos de las corredoras (en `public/`) y, si corresponde, matrícula.
export const EQUIPO: readonly Integrante[] = [
  { nombre: "Liliana Nazar", iniciales: "LN", rol: "Corredora inmobiliaria" },
  { nombre: "María José Diez de Oñate", iniciales: "MD", rol: "Corredora inmobiliaria" },
];
