// El video de una propiedad llega como un link (`video_url`) que carga el CRM.
// Si es de YouTube o Vimeo se puede reproducir adentro de la galería; si no, se
// abre afuera. Se reconoce solo lo conocido: un iframe a un dominio
// cualquiera que escribió alguien en el CRM no se embebe.
//
// El iframe se monta recién cuando el visitante toca "reproducir": un embed de
// YouTube pesa más que toda la ficha.

export function embedDeVideo(url: string | null): string | null {
  if (url === null) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");

  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0] ?? null;
  else if (host === "youtube.com") {
    id = u.searchParams.get("v") ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(u.pathname)?.[1] ?? null;
  }
  if (id !== null && /^[\w-]{6,20}$/.test(id)) {
    // `nocookie`: el video no deja cookies de seguimiento hasta que se reproduce.
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  }

  if (host === "vimeo.com") {
    const vimeo = /^\/(\d{5,12})(?:\/|$)/.exec(u.pathname)?.[1];
    if (vimeo !== undefined) return `https://player.vimeo.com/video/${vimeo}?autoplay=1&dnt=1`;
  }

  return null;
}
