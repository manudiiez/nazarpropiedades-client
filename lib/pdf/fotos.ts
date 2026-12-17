import sharp from "sharp";
import type { Photo } from "@/lib/domain";
import { esFotoDeR2 } from "@/lib/imagenes-remotas";

// Las fotos del PDF. La API sirve la foto en WebP de 1400px, que el PDF no
// acepta (react-pdf lee JPEG y PNG) y que, con 20 o 30 fotos, haría un archivo
// de decenas de MB. Se bajan desde el server, se achican y pasan a JPEG.
//
// A 900px una foto de media página A4 (unos 9 cm) queda por encima de 200 dpi:
// se imprime bien y el PDF completo ronda los pocos MB.

const ANCHO = 900;
const CALIDAD = 72;
// Tope de fotos: el PDF es un resumen, y cada foto es un pedido a R2 y trabajo
// de `sharp`. Las que no entran se ven en la ficha (el QR lleva ahí).
export const MAXIMO_DE_FOTOS = 30;
const EN_PARALELO = 4;
const TIEMPO_MAXIMO_MS = 10_000;
// Una foto de 1400px en WebP pesa unos cientos de KB: más de esto no es una
// foto nuestra.
const BYTES_MAXIMOS = 15 * 1024 * 1024;

export interface FotoDelPdf {
  data: Buffer;
  ancho: number;
  alto: number;
}

// Una foto que falla (no existe, tarda, no es una imagen) se saltea: el PDF
// sale con las demás antes que no salir. El orden se respeta.
export async function fotosDelPdf(fotos: Photo[]): Promise<FotoDelPdf[]> {
  const urls = [...fotos]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((foto) => foto.url)
    .filter(esFotoDeR2)
    .slice(0, MAXIMO_DE_FOTOS);

  const salida: (FotoDelPdf | null)[] = new Array(urls.length).fill(null);
  let siguiente = 0;
  async function trabajador() {
    while (siguiente < urls.length) {
      const i = siguiente++;
      salida[i] = await prepararFoto(urls[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(EN_PARALELO, urls.length) }, trabajador));
  return salida.filter((foto): foto is FotoDelPdf => foto !== null);
}

async function prepararFoto(url: string): Promise<FotoDelPdf | null> {
  try {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS), redirect: "error" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const largo = Number(respuesta.headers.get("content-length") ?? "0");
    if (largo > BYTES_MAXIMOS) throw new Error(`demasiado grande (${largo} bytes)`);
    const original = Buffer.from(await respuesta.arrayBuffer());
    if (original.byteLength > BYTES_MAXIMOS) throw new Error("demasiado grande");

    const { data, info } = await sharp(original, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: ANCHO, withoutEnlargement: true })
      .jpeg({ quality: CALIDAD, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    return { data, ancho: info.width, alto: info.height };
  } catch (error) {
    console.warn(`[pdf] No se pudo preparar la foto ${url}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}
