/* eslint-disable jsx-a11y/alt-text -- El <Image> de react-pdf no es un <img>: no tiene `alt` y no termina en HTML. */
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { FotoDelPdf } from "./fotos";
import type { Fila, ModeloDelPdf } from "./modelo";
import { COLOR, TEXTO, TRACKING_WIDEST, px } from "./tokens";

// El PDF de la ficha. Diseño: Claude Design, "PDF de la propiedad" (#88):
//
//   1. Portada: foto de portada chica, operación y tipo, título, ubicación,
//      precio, cifras clave, descripción y el QR a la ficha.
//   2. Características por sección, amenities y "Cerca de".
//   3. Todas las fotos menos la portada, de a dos por fila.
//
// Solo dibuja lo que trae el modelo (`modelo.ts`): ninguna regla de qué se
// muestra vive acá. Lo que viene vacío no se dibuja.
//
// El contenido fluye: una descripción larga empuja el QR a la página
// siguiente en vez de cortarse. Encabezado y pie se repiten (`fixed`).

const FUENTES = path.join(process.cwd(), "lib", "pdf", "fuentes");
Font.register({
  family: "Jost",
  fonts: [
    { src: path.join(FUENTES, "jost-latin-300-normal.woff"), fontWeight: 300 },
    { src: path.join(FUENTES, "jost-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(FUENTES, "jost-latin-500-normal.woff"), fontWeight: 500 },
  ],
});
// Sin guiones de corte: react-pdf parte palabras en inglés por defecto, y en
// un precio o una dirección eso se lee como un error.
Font.registerHyphenationCallback((palabra) => [palabra]);

const MARGEN_X = px(56);
const ANCHO_A4 = 595.28;
const ALTO_A4 = 841.89;
// Dos líneas de contacto, con un poco de aire abajo.
const ALTO_DEL_PIE = px(12) + 2 * TEXTO.micro * 1.5 + px(4);
const ANCHO_UTIL = ANCHO_A4 - MARGEN_X * 2;
const SEPARACION_DE_FOTOS = px(12);
const ANCHO_DE_FOTO = (ANCHO_UTIL - SEPARACION_DE_FOTOS) / 2;

const s = StyleSheet.create({
  pagina: {
    paddingTop: px(48 + 30 + 16 + 28),
    paddingBottom: px(36) + ALTO_DEL_PIE + px(28),
    paddingHorizontal: MARGEN_X,
    fontFamily: "Jost",
    fontWeight: 400,
    fontSize: TEXTO.ui,
    color: COLOR.ink,
    backgroundColor: COLOR.white,
  },
  encabezado: {
    position: "absolute",
    top: px(48),
    left: MARGEN_X,
    right: MARGEN_X,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: px(16),
    borderBottomWidth: 1,
    borderBottomColor: COLOR.ink,
  },
  logo: { height: px(30), width: px(30) * (900 / 277) },
  rotulo: { fontSize: TEXTO.micro, letterSpacing: TEXTO.micro * TRACKING_WIDEST, textTransform: "uppercase", color: COLOR.muted },
  // Anclado desde ARRIBA con alto fijo: con `bottom`, react-pdf dibujaba el
  // pie al principio de las páginas que salen de partir el contenido.
  pie: {
    position: "absolute",
    left: MARGEN_X,
    right: MARGEN_X,
    top: ALTO_A4 - px(36) - ALTO_DEL_PIE,
    height: ALTO_DEL_PIE,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingTop: px(12),
    borderTopWidth: 1,
    borderTopColor: COLOR.line,
    fontSize: TEXTO.micro,
    color: COLOR.muted,
  },
  // El interlineado va en las líneas y NO en el pie: heredado por el texto
  // del número de página (un `render`), react-pdf no lo dibujaba.
  // Con su `fontSize`: el `lineHeight` sin unidad se resuelve contra el tamaño
  // del propio texto, y heredado del pie quedaba contra el default (el doble).
  lineaDelPie: { fontSize: TEXTO.micro, lineHeight: 1.5 },
  // Con ancho fijo: el texto de un `render` se mide antes de saber el total
  // de páginas.
  numeroDePagina: { width: px(60), textAlign: "right" },

  portada: { flexDirection: "row", gap: px(28), marginBottom: px(28) },
  fotoDePortada: { width: px(320), height: px(240), objectFit: "cover" },
  sinFoto: { width: px(320), height: px(240), backgroundColor: COLOR.stone },
  resumen: { flex: 1, gap: px(14) },
  etiquetas: { flexDirection: "row", alignItems: "center", gap: px(8) },
  operacion: {
    backgroundColor: COLOR.ink,
    color: COLOR.white,
    fontSize: TEXTO.micro,
    letterSpacing: TEXTO.micro * TRACKING_WIDEST,
    textTransform: "uppercase",
    paddingVertical: px(5),
    paddingHorizontal: px(8),
    borderRadius: px(2),
  },
  titulo: { fontSize: TEXTO.heading, lineHeight: 1.15, fontWeight: 300 },
  ubicacion: { fontSize: TEXTO.ui, lineHeight: 1.5, color: COLOR.inkSoft },
  bloqueDePrecio: { paddingTop: px(10), borderTopWidth: 1, borderTopColor: COLOR.line, gap: px(2) },
  precio: { fontSize: TEXTO.display, lineHeight: 1.1, fontWeight: 300 },
  secundario: { fontSize: TEXTO.small, color: COLOR.muted },

  destacados: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLOR.line,
    marginBottom: px(28),
  },
  destacado: { flex: 1, paddingVertical: px(14), gap: px(2) },
  destacadoConBorde: { borderLeftWidth: 1, borderLeftColor: COLOR.lineSoft, paddingLeft: px(16) },
  cifra: { fontSize: TEXTO.title, fontWeight: 500 },
  leyenda: { fontSize: TEXTO.caption, color: COLOR.muted },

  bloque: { marginBottom: px(28), gap: px(12) },
  subtitulo: { fontSize: TEXTO.title, fontWeight: 400 },
  parrafo: { fontSize: TEXTO.ui, lineHeight: 1.65, maxWidth: px(640) },

  qr: { flexDirection: "row", alignItems: "center", gap: px(24), padding: px(20), backgroundColor: COLOR.canvas },
  marcoDelQr: { padding: px(8), backgroundColor: COLOR.white },
  imagenDelQr: { width: px(100), height: px(100) },
  textoDelQr: { flex: 1, gap: px(6) },
  llamado: { fontSize: TEXTO.titleSm, lineHeight: 1.3 },
  ayuda: { fontSize: TEXTO.small, lineHeight: 1.5, color: COLOR.inkSoft },
  url: { fontSize: TEXTO.small, fontWeight: 500 },

  tituloDePagina: { fontSize: TEXTO.heading, lineHeight: 1.15, fontWeight: 300, marginBottom: px(18) },
  grupos: { flexDirection: "row", flexWrap: "wrap", columnGap: px(40), rowGap: px(22), marginBottom: px(28) },
  grupo: { width: (ANCHO_UTIL - px(40)) / 2 },
  tituloDeGrupo: {
    fontSize: TEXTO.micro,
    letterSpacing: TEXTO.micro * TRACKING_WIDEST,
    textTransform: "uppercase",
    fontWeight: 500,
    color: COLOR.inkSoft,
    marginBottom: px(4),
  },
  fila: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: px(16),
    paddingVertical: px(8),
    borderBottomWidth: 1,
    borderBottomColor: COLOR.line,
    fontSize: TEXTO.small,
  },
  etiquetaDeFila: { color: COLOR.inkSoft, flexShrink: 1 },
  valorDeFila: { fontWeight: 500, textAlign: "right" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: px(8) },
  chip: {
    paddingVertical: px(7),
    paddingHorizontal: px(12),
    borderWidth: 1,
    borderColor: COLOR.line,
    fontSize: TEXTO.small,
  },
  dosColumnas: { flexDirection: "row", flexWrap: "wrap", columnGap: px(40) },

  filaDeFotos: { flexDirection: "row", gap: SEPARACION_DE_FOTOS, marginBottom: SEPARACION_DE_FOTOS },
  foto: { width: ANCHO_DE_FOTO, height: ANCHO_DE_FOTO * 0.75, objectFit: "cover" },
});

export interface DatosDelDocumento {
  modelo: ModeloDelPdf;
  logo: Buffer;
  qr: Buffer | null;
  portada: FotoDelPdf | null;
  galeria: FotoDelPdf[];
}

export function DocumentoDeLaPropiedad({ modelo, logo, qr, portada, galeria }: DatosDelDocumento) {
  const precio = modelo.periodo === null ? modelo.precio : `${modelo.precio} ${modelo.periodo}`;

  return (
    <Document title={modelo.titulo} author="Nazar Propiedades" subject={`Ficha de la propiedad N.º ${modelo.id}`} language="es-AR">
      <Page size="A4" style={s.pagina}>
        <View style={s.encabezado} fixed>
          <Image src={{ data: logo, format: "png" }} style={s.logo} />
          <Text
            style={s.rotulo}
            render={({ pageNumber }) =>
              pageNumber === 1 ? `Ficha de la propiedad · Cód. ${modelo.id}` : `Cód. ${modelo.id} · ${precio}`
            }
          />
        </View>

        <View style={s.portada} wrap={false}>
          {portada === null ? (
            <View style={s.sinFoto} />
          ) : (
            <Image src={{ data: portada.data, format: "jpg" }} style={s.fotoDePortada} />
          )}
          <View style={s.resumen}>
            <View style={s.etiquetas}>
              <Text style={s.operacion}>{modelo.operacion}</Text>
              <Text style={s.rotulo}>{modelo.tipo}</Text>
            </View>
            <Text style={s.titulo}>{modelo.titulo}</Text>
            {modelo.ubicacion === "" ? null : <Text style={s.ubicacion}>{modelo.ubicacion}</Text>}
            <View style={s.bloqueDePrecio}>
              <Text style={s.precio}>{modelo.precio}</Text>
              {modelo.periodo === null ? null : <Text style={s.secundario}>{modelo.periodo}</Text>}
              {modelo.expensas === null ? null : <Text style={s.secundario}>{modelo.expensas}</Text>}
            </View>
          </View>
        </View>

        {modelo.destacados.length === 0 ? null : (
          <View style={s.destacados} wrap={false}>
            {modelo.destacados.map((d, i) => (
              <View key={d.etiqueta} style={i === 0 ? s.destacado : [s.destacado, s.destacadoConBorde]}>
                <Text style={s.cifra}>{d.valor}</Text>
                <Text style={s.leyenda}>{d.etiqueta}</Text>
              </View>
            ))}
          </View>
        )}

        {modelo.parrafos.length === 0 ? null : (
          <View style={s.bloque}>
            <Text style={s.subtitulo} minPresenceAhead={40}>
              Descripción
            </Text>
            {modelo.parrafos.map((parrafo, i) => (
              <Text key={i} style={s.parrafo}>
                {parrafo}
              </Text>
            ))}
          </View>
        )}

        {qr === null || modelo.urlDeLaFicha === null ? null : (
          <View style={s.qr} wrap={false}>
            <View style={s.marcoDelQr}>
              <Image src={{ data: qr, format: "png" }} style={s.imagenDelQr} />
            </View>
            <View style={s.textoDelQr}>
              <Text style={s.llamado}>Mirá todas las fotos, el video y la ubicación</Text>
              <Text style={s.ayuda}>Escaneá el código o entrá a la ficha. Ahí también podés consultar o coordinar una visita.</Text>
              <Text style={s.url}>{modelo.urlVisible}</Text>
            </View>
          </View>
        )}

        <Caracteristicas modelo={modelo} />

        {galeria.length === 0 ? null : (
          <View break>
            <Text style={s.tituloDePagina}>Fotos</Text>
            {pares(galeria).map((par, i) => (
              <View key={i} style={s.filaDeFotos} wrap={false}>
                {par.map((foto, j) => (
                  <Image key={j} src={{ data: foto.data, format: "jpg" }} style={s.foto} />
                ))}
              </View>
            ))}
          </View>
        )}

        <View style={s.pie} fixed>
          <View>
            {modelo.contacto.lineas.map((linea) => (
              <Text key={linea} style={s.lineaDelPie}>
                {linea}
              </Text>
            ))}
            {modelo.contacto.corredor === null ? null : <Text style={s.lineaDelPie}>{modelo.contacto.corredor}</Text>}
          </View>
          <Text style={s.numeroDePagina} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

function Caracteristicas({ modelo }: { modelo: ModeloDelPdf }) {
  const hayAlgo = modelo.caracteristicas.length > 0 || modelo.amenities.length > 0 || modelo.cercaDe.length > 0;
  if (!hayAlgo) return null;

  return (
    <View break>
      {modelo.caracteristicas.length === 0 ? null : (
        <>
          <Text style={s.tituloDePagina}>Características</Text>
          <View style={s.grupos}>
            {modelo.caracteristicas.map((grupo) => (
              <View key={grupo.titulo} style={s.grupo} wrap={false}>
                <Text style={s.tituloDeGrupo}>{grupo.titulo}</Text>
                <Filas filas={grupo.filas} />
              </View>
            ))}
          </View>
        </>
      )}

      {modelo.amenities.length === 0 ? null : (
        <View style={s.bloque} wrap={false}>
          <Text style={s.subtitulo}>Amenities</Text>
          <View style={s.chips}>
            {modelo.amenities.map((amenity) => (
              <Text key={amenity} style={s.chip}>
                {amenity}
              </Text>
            ))}
          </View>
        </View>
      )}

      {modelo.cercaDe.length === 0 ? null : (
        <View style={s.bloque} wrap={false}>
          <Text style={s.subtitulo}>Cerca de</Text>
          <View style={s.dosColumnas}>
            {modelo.cercaDe.map((fila, i) => (
              <View key={`${fila.etiqueta}-${i}`} style={[s.fila, s.grupo]}>
                <Text style={s.etiquetaDeFila}>{fila.etiqueta}</Text>
                <Text style={s.valorDeFila}>{fila.valor}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

function Filas({ filas }: { filas: Fila[] }) {
  return (
    <View>
      {filas.map((fila, i) => (
        <View key={`${fila.etiqueta}-${i}`} style={s.fila}>
          <Text style={s.etiquetaDeFila}>{fila.etiqueta}</Text>
          <Text style={s.valorDeFila}>{fila.valor}</Text>
        </View>
      ))}
    </View>
  );
}

function pares<T>(lista: T[]): T[][] {
  const salida: T[][] = [];
  for (let i = 0; i < lista.length; i += 2) salida.push(lista.slice(i, i + 2));
  return salida;
}
