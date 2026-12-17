import type { NextRequest } from "next/server";
import { getContacto, getSiteUrl } from "@/lib/config";
import { getListing } from "@/lib/data/queries";
import { idDePropiedadDesdeParam } from "@/lib/format";
import { generarPdfDeLaPropiedad } from "@/lib/pdf/generar";
import { nombreDeArchivo } from "@/lib/pdf/modelo";

// `/propiedad/{id}/ficha.pdf`: el resumen de la propiedad para descargar
// (issue #88). Se genera en el server del front y no en la API porque todo lo
// que decide cómo se ve una propiedad —formateo, nombres de sección, la regla
// de `showMap`, el link canónico del QR, el contacto— vive acá.
//
// El segmento `ficha.pdf` es estático y gana sobre el catch-all opcional de la
// ficha (`[[...slug]]`): ningún slug es "ficha.pdf", porque `aSlug` no deja
// puntos.
//
// A diferencia de la página, acá sí hay códigos de estado de verdad: un route
// handler no hace streaming de una cáscara, así que un id inexistente es 404.

export async function GET(_request: NextRequest, ctx: RouteContext<"/propiedad/[id]/ficha.pdf">) {
  const { id: crudo } = await ctx.params;
  const id = idDePropiedadDesdeParam(crudo);
  if (id === null) return texto(404, "No encontramos esta propiedad.");

  const resultado = await getListing(id);
  if (!resultado.ok) {
    // La falla ya se logueó en la capa de datos.
    return texto(resultado.failure.retryable ? 503 : 502, "No pudimos generar el PDF. Probá de nuevo en un rato.");
  }
  const listing = resultado.data;
  if (listing === null) return texto(404, "No encontramos esta propiedad.");

  let pdf: Uint8Array;
  try {
    pdf = await generarPdfDeLaPropiedad(listing, getContacto(), getSiteUrl());
  } catch (error) {
    console.error(`[pdf] Falló el PDF de la propiedad ${id}:`, error);
    return texto(500, "No pudimos generar el PDF. Probá de nuevo en un rato.");
  }

  return new Response(pdf as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(pdf.byteLength),
      "Content-Disposition": `attachment; filename="${nombreDeArchivo(listing)}"`,
      // El PDF repite la ficha: que no compita con ella en Google.
      "X-Robots-Tag": "noindex",
      // El navegador puede reusarlo un rato; el precio puede cambiar, así que
      // no más que eso. El caché que importa es el del server (`use cache`).
      "Cache-Control": "private, max-age=300",
    },
  });
}

function texto(status: number, mensaje: string): Response {
  return new Response(mensaje, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store" },
  });
}
