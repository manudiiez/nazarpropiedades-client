import type { NewInquiry } from "@/lib/domain";
import { CONSULTA_ENVIADA, PARAM_CONSULTA, parsearConsulta, valoresEnviados } from "./consulta";

// El pedido de la página de propietarios ("Vendé o alquilá tu propiedad").
//
// Va al mismo endpoint que cualquier consulta, con la fuente
// `trabajar_con_mi_propiedad`, pero el formulario no tiene un campo de texto
// libre: pregunta qué quiere hacer (vender, alquilar, tasar) y el tipo de
// propiedad. La API exige `descripcion`, así que se arma acá con esas
// respuestas, en una frase que el corredor lee en el CRM.
//
// Como en la consulta general, esto no depende de Next ni de la red: se
// testea sin levantar el server.

export const RUTA_PROPIETARIOS = "/propietarios";

// A dónde vuelve la action después de crear el pedido. Fijo, no viene del
// formulario: no hay nada que validar y no puede convertirse en un redirector.
export const CONFIRMACION_DEL_PEDIDO = `${RUTA_PROPIETARIOS}?${PARAM_CONSULTA}=${CONSULTA_ENVIADA}`;

// Los campos propios del pedido. Nombre, apellido, teléfono y email usan los
// de la consulta general (`CAMPOS`), así los errores del server marcan el
// mismo input.
export const CAMPOS_DEL_PEDIDO = {
  operacion: "operacion",
  tipo: "tipo",
} as const;

// Se puede elegir más de una: quien quiere vender muchas veces también quiere
// saber cuánto vale, y hay quien duda entre vender y alquilar.
export const OPERACIONES_DEL_PEDIDO = [
  { valor: "vender", etiqueta: "Vender" },
  { valor: "alquilar", etiqueta: "Alquilar" },
  { valor: "tasar", etiqueta: "Tasar" },
] as const;

export type OperacionDelPedido = (typeof OPERACIONES_DEL_PEDIDO)[number]["valor"];

// El tipo viaja con su etiqueta (la del catálogo) porque solo termina en el
// texto de la consulta. Igual se acota: el valor lo manda el visitante.
const MAX_TIPO = 60;

export function operacionesDelPedido(formData: FormData): OperacionDelPedido[] {
  const elegidas = new Set(formData.getAll(CAMPOS_DEL_PEDIDO.operacion));
  // En el orden del formulario, sin repetidas y solo las que existen.
  return OPERACIONES_DEL_PEDIDO.map((o) => o.valor).filter((valor) => elegidas.has(valor));
}

export function tipoDelPedido(formData: FormData): string | null {
  const valor = formData.get(CAMPOS_DEL_PEDIDO.tipo);
  if (typeof valor !== "string") return null;
  // Sin saltos de línea ni caracteres de control: es texto que va al CRM.
  const limpio = valor.replace(/[\p{Cc}]/gu, " ").replace(/\s+/g, " ").trim();
  return limpio === "" ? null : limpio.slice(0, MAX_TIPO);
}

// "vender, alquilar y tasar"
function enumerar(palabras: readonly string[]): string {
  if (palabras.length <= 1) return palabras.join("");
  return `${palabras.slice(0, -1).join(", ")} y ${palabras.at(-1)}`;
}

// La frase que lee el corredor. Sin operación elegida igual es un pedido
// válido: alguien que dejó su WhatsApp para hablar de su propiedad es un
// contacto, y frenarlo por no tocar un botón lo pierde.
export function descripcionDelPedido(operaciones: readonly OperacionDelPedido[], tipo: string | null): string {
  const que =
    operaciones.length === 0
      ? "Pide que lo contacten por su propiedad"
      : `Quiere ${enumerar(operaciones)} su propiedad`;
  const deQueTipo = tipo === null ? "" : ` (${tipo})`;
  return `${que}${deQueTipo}. Pedido desde la página de propietarios.`;
}

export function parsearPedidoDePropietario(formData: FormData): NewInquiry {
  const { nombre, apellido, numero, email } = parsearConsulta(formData);
  return {
    nombre,
    apellido,
    numero,
    email,
    fuente: "trabajar_con_mi_propiedad",
    descripcion: descripcionDelPedido(operacionesDelPedido(formData), tipoDelPedido(formData)),
  };
}

// Lo que el visitante eligió y escribió, para repoblar el formulario si el
// envío falla. Las operaciones van separadas por coma.
export function valoresDelPedido(formData: FormData): Record<string, string> {
  return {
    ...valoresEnviados(formData),
    [CAMPOS_DEL_PEDIDO.operacion]: operacionesDelPedido(formData).join(","),
    [CAMPOS_DEL_PEDIDO.tipo]: tipoDelPedido(formData) ?? "",
  };
}
