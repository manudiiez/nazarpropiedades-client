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
