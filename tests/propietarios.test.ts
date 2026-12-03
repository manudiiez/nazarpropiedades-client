import { describe, expect, it } from "vitest";
import { validateInquiry } from "@/lib/data/validate-inquiry";
import {
  CAMPOS_DEL_PEDIDO,
  CONFIRMACION_DEL_PEDIDO,
  descripcionDelPedido,
  operacionesDelPedido,
  parsearPedidoDePropietario,
  tipoDelPedido,
  valoresDelPedido,
} from "@/lib/forms/propietarios";

const form = (valores: Record<string, string | string[]>): FormData => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(valores)) {
    for (const valor of Array.isArray(v) ? v : [v]) fd.append(k, valor);
  }
  return fd;
};

const datos = { nombre: "Ana", apellido: "Díaz", numero: "261 456-7890", email: "" };

describe("operacionesDelPedido", () => {
  it("devuelve las elegidas en el orden del formulario, sin repetidas", () => {
    const fd = form({ [CAMPOS_DEL_PEDIDO.operacion]: ["tasar", "vender", "tasar"] });
    expect(operacionesDelPedido(fd)).toEqual(["vender", "tasar"]);
  });

  it("ignora valores que no son una operación", () => {
    const fd = form({ [CAMPOS_DEL_PEDIDO.operacion]: ["permutar", "alquilar"] });
    expect(operacionesDelPedido(fd)).toEqual(["alquilar"]);
  });
});

describe("tipoDelPedido", () => {
  it("vacío es null", () => {
    expect(tipoDelPedido(form({ [CAMPOS_DEL_PEDIDO.tipo]: "  " }))).toBeNull();
    expect(tipoDelPedido(form({}))).toBeNull();
  });

  it("saca saltos de línea y acota el largo", () => {
    const tipo = tipoDelPedido(form({ [CAMPOS_DEL_PEDIDO.tipo]: `Casa\n\nURGENTE ${"x".repeat(200)}` }));
    expect(tipo).not.toContain("\n");
    expect(tipo!.length).toBeLessThanOrEqual(60);
    expect(tipo!.startsWith("Casa URGENTE")).toBe(true);
  });
});

describe("descripcionDelPedido", () => {
  it("enumera las operaciones y agrega el tipo", () => {
    expect(descripcionDelPedido(["vender", "alquilar", "tasar"], "Casa")).toBe(
      "Quiere vender, alquilar y tasar su propiedad (Casa). Pedido desde la página de propietarios.",
    );
    expect(descripcionDelPedido(["vender"], null)).toBe(
      "Quiere vender su propiedad. Pedido desde la página de propietarios.",
    );
  });

  it("sin operación igual es un pedido con texto", () => {
    expect(descripcionDelPedido([], null)).toMatch(/^Pide que lo contacten/);
  });
});

describe("parsearPedidoDePropietario", () => {
  it("arma una consulta válida con la fuente de propietarios", () => {
    const consulta = parsearPedidoDePropietario(
      form({ ...datos, [CAMPOS_DEL_PEDIDO.operacion]: "vender", [CAMPOS_DEL_PEDIDO.tipo]: "Departamento" }),
    );
    expect(consulta).toEqual({
      nombre: "Ana",
      apellido: "Díaz",
      numero: "261 456-7890",
      email: undefined,
      fuente: "trabajar_con_mi_propiedad",
      descripcion: "Quiere vender su propiedad (Departamento). Pedido desde la página de propietarios.",
    });
    expect(() => validateInquiry(consulta)).not.toThrow();
  });

  it("no acepta la fuente ni la descripción del formulario", () => {
    const consulta = parsearPedidoDePropietario(
      form({ ...datos, fuente: "propiedad_individual", descripcion: "otra cosa", listingId: "4" }),
    );
    expect(consulta.fuente).toBe("trabajar_con_mi_propiedad");
    expect(consulta.descripcion).not.toBe("otra cosa");
    expect(consulta.listingId).toBeUndefined();
  });
});

describe("valoresDelPedido", () => {
  it("guarda las operaciones y el tipo para repoblar el formulario", () => {
    const valores = valoresDelPedido(
      form({ ...datos, [CAMPOS_DEL_PEDIDO.operacion]: ["vender", "tasar"], [CAMPOS_DEL_PEDIDO.tipo]: "PH" }),
    );
    expect(valores[CAMPOS_DEL_PEDIDO.operacion]).toBe("vender,tasar");
    expect(valores[CAMPOS_DEL_PEDIDO.tipo]).toBe("PH");
    expect(valores.nombre).toBe("Ana");
  });
});

it("la confirmación vuelve a la página de propietarios", () => {
  expect(CONFIRMACION_DEL_PEDIDO).toBe("/propietarios?consulta=enviada");
});
