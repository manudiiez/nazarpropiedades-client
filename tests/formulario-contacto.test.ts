import { describe, expect, it } from "vitest";
import { validateInquiry } from "@/lib/data/validate-inquiry";
import { CAMPOS } from "@/lib/forms/consulta";
import {
  CAMPO_MOTIVO,
  CONFIRMACION_DE_CONTACTO,
  descripcionDeContacto,
  MAX_TEXTO_DE_CONTACTO,
  motivoDeContacto,
  MOTIVOS_DE_CONTACTO,
  parsearConsultaDeContacto,
  valoresDeContacto,
} from "@/lib/forms/contacto";

const form = (valores: Record<string, string>): FormData => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(valores)) fd.append(k, v);
  return fd;
};

const datos = { nombre: "Ana", apellido: "Díaz", numero: "261 456-7890", email: "" };
const motivo = (valor: string) => MOTIVOS_DE_CONTACTO.find((m) => m.valor === valor)!;

describe("motivoDeContacto", () => {
  it("devuelve el elegido", () => {
    expect(motivoDeContacto(form({ [CAMPO_MOTIVO]: "alquilar" })).valor).toBe("alquilar");
  });

  it("un valor inventado o ausente cae en 'otra', sin atribuir una intención", () => {
    expect(motivoDeContacto(form({ [CAMPO_MOTIVO]: "hackear" })).valor).toBe("otra");
    expect(motivoDeContacto(form({})).valor).toBe("otra");
  });
});

describe("la fuente sale del motivo", () => {
  it("vender o alquilar mi propiedad es un pedido de propietario", () => {
    const consulta = parsearConsultaDeContacto(form({ ...datos, [CAMPO_MOTIVO]: "propietario" }));
    expect(consulta.fuente).toBe("trabajar_con_mi_propiedad");
  });

  it("comprar, alquilar y otra son consultas generales", () => {
    for (const valor of ["comprar", "alquilar", "otra"]) {
      expect(parsearConsultaDeContacto(form({ ...datos, [CAMPO_MOTIVO]: valor })).fuente).toBe("consulta_general");
    }
  });

  it("nunca manda listingId ni toma una fuente del formulario", () => {
    const consulta = parsearConsultaDeContacto(
      form({ ...datos, [CAMPO_MOTIVO]: "comprar", [CAMPOS.fuente]: "propiedad_individual", [CAMPOS.listingId]: "7" }),
    );
    expect(consulta.fuente).toBe("consulta_general");
    expect(consulta.listingId).toBeUndefined();
  });
});

describe("descripcionDeContacto", () => {
  it("sin texto, el motivo alcanza", () => {
    expect(descripcionDeContacto(motivo("comprar"), "   ")).toBe(
      "Quiero comprar. Consulta desde la página de contacto.",
    );
  });

  it("con texto, va en un párrafo aparte", () => {
    expect(descripcionDeContacto(motivo("otra"), " ¿Hacen tasaciones? ")).toBe(
      "Otra consulta. Consulta desde la página de contacto.\n\n¿Hacen tasaciones?",
    );
  });

  it("el texto al tope del navegador sigue entrando en el de la API", () => {
    const consulta = parsearConsultaDeContacto(
      form({ ...datos, [CAMPO_MOTIVO]: "propietario", [CAMPOS.descripcion]: "x".repeat(MAX_TEXTO_DE_CONTACTO) }),
    );
    expect(() => validateInquiry(consulta)).not.toThrow();
  });
});

describe("parsearConsultaDeContacto", () => {
  it("sin texto libre es una consulta válida", () => {
    const consulta = parsearConsultaDeContacto(form({ ...datos, [CAMPO_MOTIVO]: "comprar" }));
    expect(() => validateInquiry(consulta)).not.toThrow();
    expect(consulta.email).toBeUndefined();
  });
});

describe("valoresDeContacto", () => {
  it("devuelve el texto del visitante, no la descripción armada, y el motivo", () => {
    const valores = valoresDeContacto(
      form({ ...datos, [CAMPO_MOTIVO]: "alquilar", [CAMPOS.descripcion]: "Busco depto" }),
    );
    expect(valores[CAMPOS.descripcion]).toBe("Busco depto");
    expect(valores[CAMPO_MOTIVO]).toBe("alquilar");
    expect(valores[CAMPOS.nombre]).toBe("Ana");
  });
});

it("la confirmación vuelve a /contacto con ?consulta=enviada", () => {
  expect(CONFIRMACION_DE_CONTACTO).toBe("/contacto?consulta=enviada");
});
