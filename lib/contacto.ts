// Cómo se usan los datos de contacto. Los datos en sí NO están acá: salen de
// variables de entorno (`getContacto()` en lib/config.ts).

// A dónde lleva "Escribinos por WhatsApp". Sin número configurado va a
// /contacto, que siempre existe, en lugar de a un `wa.me/` roto.
export function urlDeWhatsapp(whatsapp: string | null, mensaje?: string): string {
  if (whatsapp === null) return "/contacto";
  const texto = mensaje === undefined ? "" : `?text=${encodeURIComponent(mensaje)}`;
  return `https://wa.me/${whatsapp}${texto}`;
}

// El número tal como se lee: `5492611234567` → `+54 9 261 123-4567`.
//
// Solo se agrupa un celular de Mendoza (característica 261): en Argentina la
// característica mide de 2 a 4 dígitos según la zona, y agrupar sin saberla
// parte mal el número. Cualquier otro se muestra con el "+" y nada más.
export function whatsappLegible(whatsapp: string): string {
  const m = /^549261(\d{3})(\d{4})$/.exec(whatsapp);
  return m === null ? `+${whatsapp}` : `+54 9 261 ${m[1]}-${m[2]}`;
}

// El `tel:` de un teléfono escrito como se lee ("(261) 423-0000"): solo
// dígitos y el "+" inicial, que es lo que entienden todos los marcadores.
export function urlDeTelefono(telefono: string): string {
  const limpio = telefono.trim().replace(/(?!^\+)[^\d]/g, "");
  return `tel:${limpio}`;
}

// "Cómo llegar": la búsqueda de la dirección en Google Maps, con su URL
// pública documentada (`api=1`), que no necesita API key y en el celular abre
// la app. No hay coordenadas de la oficina, y la búsqueda resuelve la
// dirección tal como la escribe la inmobiliaria.
export function urlDeComoLlegar(direccion: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion.trim())}`;
}

// "Corredor responsable" o "Corredores responsables", según cuántos haya.
export function rotuloDeCorredores(cantidad: number): string {
  return cantidad === 1 ? "Corredor responsable" : "Corredores responsables";
}

// Un corredor en una línea: "Liliana Nazar · Matrícula 217".
export function lineaDeCorredor(corredor: { nombre: string; matricula: string }): string {
  return `${corredor.nombre} · Matrícula ${corredor.matricula}`;
}

