import QRCode from "qrcode";
import { COLOR } from "./tokens";

// El QR de la ficha, como PNG. Corrección de errores "M": aguanta una mancha o
// una impresión mala y deja el código chico para una URL de este largo.
// Sin margen propio: el recuadro del PDF ya le da el blanco alrededor.
export async function qrDeLaFicha(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 0,
    scale: 8,
    color: { dark: COLOR.ink, light: COLOR.white },
  });
}
