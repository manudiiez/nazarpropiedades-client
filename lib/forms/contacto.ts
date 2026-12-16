import type { InquirySource, NewInquiry } from "@/lib/domain";
import { CONSULTA_ENVIADA, PARAM_CONSULTA, parsearConsulta, valoresEnviados } from "./consulta";

// La consulta de la página /contacto.
//
// Va al mismo endpoint que cualquier consulta, con dos diferencias respecto del
// formulario general:
//
//  - pregunta "¿Sobre qué es?" (comprar, alquilar, vender o alquilar mi
//    propiedad, otra). El motivo define la fuente —"vender o alquilar mi
//    propiedad" es un pedido de propietario, igual que el de /propietarios— y
//    encabeza la descripción, que es lo que el corredor lee en el CRM;
//  - el texto libre es opcional. La API exige `descripcion`, pero con el motivo
//    ya hay algo que decir: alguien que dejó su WhatsApp es un contacto, y
//    frenarlo por no escribir un párrafo lo pierde (mismo criterio que el
//    pedido de propietarios).
//
// Como el resto de lib/forms, no depende de Next ni de la red.

export const RUTA_CONTACTO = "/contacto";

// A dónde vuelve la action después de crear la consulta. Fijo, no viene del
// formulario: no puede convertirse en un redirector abierto.
export const CONFIRMACION_DE_CONTACTO = `${RUTA_CONTACTO}?${PARAM_CONSULTA}=${CONSULTA_ENVIADA}`;

export const CAMPO_MOTIVO = "motivo";

export const MOTIVOS_DE_CONTACTO = [
  { valor: "comprar", etiqueta: "Quiero comprar", fuente: "consulta_general" },
  { valor: "alquilar", etiqueta: "Quiero alquilar", fuente: "consulta_general" },
  { valor: "propietario", etiqueta: "Vender o alquilar mi propiedad", fuente: "trabajar_con_mi_propiedad" },
  { valor: "otra", etiqueta: "Otra consulta", fuente: "consulta_general" },
] as const satisfies readonly { valor: string; etiqueta: string; fuente: InquirySource }[];

export type MotivoDeContacto = (typeof MOTIVOS_DE_CONTACTO)[number];

// El primero viene marcado, como en el diseño: es la consulta más común.
export const MOTIVO_POR_DEFECTO: MotivoDeContacto = MOTIVOS_DE_CONTACTO[0];

// Un valor que no es un motivo (lo pudo editar el visitante) cae en "otra":
// la consulta se manda igual, sin atribuirle una intención que no eligió.
export function motivoDeContacto(formData: FormData): MotivoDeContacto {
  const valor = formData.get(CAMPO_MOTIVO);
  const otra = MOTIVOS_DE_CONTACTO[MOTIVOS_DE_CONTACTO.length - 1];
  return MOTIVOS_DE_CONTACTO.find((motivo) => motivo.valor === valor) ?? otra;
}

// El tope del `<textarea>`: el de la API (5000) menos lugar para el
// encabezado que se le antepone. Sin ese margen, un texto al límite pasa el
// navegador y lo rechaza el server.
export const MAX_TEXTO_DE_CONTACTO = 4800;

// "Quiero comprar." y, si escribió algo, su texto en un párrafo aparte.
export function descripcionDeContacto(motivo: MotivoDeContacto, texto: string): string {
  const limpio = texto.trim();
  const encabezado = `${motivo.etiqueta}. Consulta desde la página de contacto.`;
  return limpio === "" ? encabezado : `${encabezado}\n\n${limpio}`;
}

export function parsearConsultaDeContacto(formData: FormData): NewInquiry {
  const { nombre, apellido, numero, email, descripcion } = parsearConsulta(formData);
  const motivo = motivoDeContacto(formData);
  return {
    nombre,
    apellido,
    numero,
    email,
    fuente: motivo.fuente,
    descripcion: descripcionDeContacto(motivo, descripcion),
  };
}

// Lo que el visitante eligió y escribió, para repoblar el formulario si el
// envío falla. La descripción es SU texto, no la armada: es lo que vuelve al
// `<textarea>`.
export function valoresDeContacto(formData: FormData): Record<string, string> {
  return { ...valoresEnviados(formData), [CAMPO_MOTIVO]: motivoDeContacto(formData).valor };
}
