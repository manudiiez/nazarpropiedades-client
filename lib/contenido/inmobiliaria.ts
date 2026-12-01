// Datos institucionales de la inmobiliaria: los usan el header, el footer y el
// botón de WhatsApp de todas las páginas.
//
// TODO: completar con los datos reales. En el diseño de Claude Design están
// entre corchetes ("[Calle 1234]", "[XXX-XXXX]") porque nadie los confirmó.
// Mientras un dato sea `null`, la UI no lo muestra o cae a /contacto: un
// número inventado en un link de WhatsApp manda consultas a un desconocido.

export interface DatosDeLaInmobiliaria {
  nombre: string;
  direccion: string | null;
  horarios: readonly string[];
  // Solo dígitos, con código de país y sin el 15: `5492611234567`.
  whatsapp: string | null;
  telefono: string | null;
  email: string | null;
  instagram: string | null;
  facebook: string | null;
  corredor: { nombre: string; matricula: string } | null;
}

export const INMOBILIARIA: DatosDeLaInmobiliaria = {
  nombre: "Nazar Propiedades",
  direccion: null,
  horarios: ["Lun a vie 9 a 18 h", "Sáb 9:30 a 13 h"],
  whatsapp: null,
  telefono: null,
  email: "hola@nazarpropiedades.com.ar",
  instagram: null,
  facebook: null,
  corredor: null,
};

// A dónde lleva "Escribinos por WhatsApp". Sin número cargado va a /contacto,
// que siempre existe, en lugar de a un `wa.me/` roto.
export function urlDeWhatsapp(mensaje?: string): string {
  if (INMOBILIARIA.whatsapp === null) return "/contacto";
  const texto = mensaje === undefined ? "" : `?text=${encodeURIComponent(mensaje)}`;
  return `https://wa.me/${INMOBILIARIA.whatsapp}${texto}`;
}

// El número tal como se lee: `+54 9 261 123-4567`.
export function whatsappLegible(numero: string): string {
  const m = /^54(9)(\d{3})(\d{3})(\d{4})$/.exec(numero);
  return m === null ? `+${numero}` : `+54 ${m[1]} ${m[2]} ${m[3]}-${m[4]}`;
}
