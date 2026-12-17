// Dónde viven las fotos de las propiedades: el bucket de Cloudflare R2 de la
// API. Lo usan `images.remotePatterns` (next.config.ts) y el PDF de la ficha,
// que baja las fotos desde el server: una sola lista para que el PDF no pueda
// pedir nada que `next/image` no aceptaría.
//
// El host es el mismo en los tres entornos (`R2_PUBLIC_URL` en el repo `api`):
// lo que cambia es el prefijo del key, que sale de `APP_ENV` en la API
// (`app/config.py`: production | development | local).
export const HOST_DE_FOTOS = "pub-e1d8737c1ea34b73bd2fa3a6728b0423.r2.dev";
export const ENTORNOS_DE_FOTOS = ["production", "development", "local"] as const;

// Lo mismo que aceptan los `remotePatterns`: https, el host de R2, un prefijo
// de entorno + `/properties/` y sin query string. Una URL que no cumple no se
// pide: las URLs las manda la API, pero el server no sale a buscar lo que sea.
export function esFotoDeR2(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== HOST_DE_FOTOS) return false;
  if (parsed.port !== "" || parsed.search !== "" || parsed.username !== "" || parsed.password !== "") return false;
  return ENTORNOS_DE_FOTOS.some((entorno) => parsed.pathname.startsWith(`/${entorno}/properties/`));
}
