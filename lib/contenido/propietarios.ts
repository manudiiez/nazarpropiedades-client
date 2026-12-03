import { fotoDeReferencia } from "./home";

// Contenido editorial de /propietarios: lo que escribe la inmobiliaria, no la
// API. La reseña es la de la home (`CONFIANZA`), con la misma marca de
// "ejemplo" hasta que haya reseñas reales.

// TODO: fotos propias (ver `fotoDeReferencia` en ./home.ts).
export const FOTO_DEL_HERO = fotoDeReferencia("1600585154340-be6161a56a0c", 1800);
export const FOTO_DE_PASOS = fotoDeReferencia("1600607687939-ce8a6c25118c", 1200);

export interface Texto {
  titulo: string;
  texto: string;
}

// TODO: confirmar con la inmobiliaria que estas promesas son las que cumple
// (sobre todo la verificación de ingresos y garantías): son textos del diseño.
export const VALORES: readonly Texto[] = [
  {
    titulo: "Un corredor para vos",
    texto:
      "La misma persona te atiende desde la primera visita hasta la firma. Sabe cómo es tu propiedad y qué necesitás.",
  },
  {
    titulo: "Filtramos a cada interesado",
    texto:
      "Verificamos identidad, ingresos y garantías de compradores e inquilinos antes de mostrar la propiedad. Así tratás solo con gente seria y buenos pagadores.",
  },
  {
    titulo: "Siempre al tanto",
    texto:
      "Te contamos por WhatsApp cada consulta, cada visita y cada oferta, sin que tengas que preguntar.",
  },
];

export const PASOS: readonly Texto[] = [
  { titulo: "Nos dejás tus datos", texto: "Con el formulario de arriba o por WhatsApp." },
  {
    titulo: "Te visitamos",
    texto: "Conocemos la propiedad y te damos un valor con operaciones reales de la zona.",
  },
  { titulo: "Nos ocupamos del resto", texto: "Publicación, filtro de interesados, visitas y papeles." },
];
