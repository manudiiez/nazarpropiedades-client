import { readFile } from "node:fs/promises";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { cacheLife, cacheTag } from "next/cache";
import type { Contacto } from "@/lib/config";
import type { Listing } from "@/lib/domain";
import { DocumentoDeLaPropiedad } from "./documento";
import { fotosDelPdf } from "./fotos";
import { modeloDelPdf } from "./modelo";
import { qrDeLaFicha } from "./qr";

// Genera el PDF de una propiedad. Es caro (bajar y achicar hasta 30 fotos y
// armar el documento), así que se cachea.
//
// La clave del caché es la propiedad ENTERA, no el id: cuando el CRM cambia el
// precio o una foto, la lectura de la propiedad (cacheada por minutos en el
// repositorio) trae otros datos, la clave cambia y el PDF se regenera. Por eso
// puede vivir horas sin quedar viejo. El contacto y `SITE_URL` también son
// parte de la clave: cambiarlos en el servidor cambia el PDF.
//
// Solo recibe datos serializables (lo exige `use cache`): la ruta lee la
// propiedad y el entorno, y le pasa el resultado.
export async function generarPdfDeLaPropiedad(
  listing: Listing,
  contacto: Contacto,
  siteUrl: string | null,
): Promise<Uint8Array> {
  "use cache";
  cacheLife("hours");
  cacheTag("listings", `pdf-${listing.id}`);

  const modelo = modeloDelPdf(listing, contacto, siteUrl);
  // La portada es la primera foto; la galería, todas las demás.
  const [fotos, logo, qr] = await Promise.all([
    fotosDelPdf(listing.photos),
    readFile(path.join(process.cwd(), "public", "nazar-logo.png")),
    modelo.urlDeLaFicha === null ? null : qrDeLaFicha(modelo.urlDeLaFicha),
  ]);
  const [portada = null, ...galeria] = fotos;

  const pdf = await renderToBuffer(
    <DocumentoDeLaPropiedad modelo={modelo} logo={logo} qr={qr} portada={portada} galeria={galeria} />,
  );
  return new Uint8Array(pdf);
}
