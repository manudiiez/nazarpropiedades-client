import { describe, expect, it } from "vitest";
import {
  MAX_BUSQUEDAS,
  MAX_FAVORITOS,
  alternarFavorito,
  esUrlDeListado,
  guardarBusqueda,
  leerBusquedas,
  leerFavoritos,
  quitarBusqueda,
  type BusquedaGuardada,
} from "@/lib/guardados";

const busqueda = (url: string, titulo = "Casas"): BusquedaGuardada => ({
  url,
  titulo,
  resumen: [],
  guardadaEl: "2026-12-01T00:00:00.000Z",
});

describe("favoritos", () => {
  it("lo que no es una lista de ids se descarta sin romper", () => {
    expect(leerFavoritos(null)).toEqual([]);
    expect(leerFavoritos("no es json")).toEqual([]);
    expect(leerFavoritos('{"a":1}')).toEqual([]);
    expect(leerFavoritos('[1, "2", -3, 4.5, 1, 7]')).toEqual([1, 7]);
  });

  it("alternar agrega al principio y quita si ya estaba", () => {
    expect(alternarFavorito([1, 2], 3)).toEqual([3, 1, 2]);
    expect(alternarFavorito([1, 2], 1)).toEqual([2]);
  });

  it("respeta el tope", () => {
    const llenos = Array.from({ length: MAX_FAVORITOS }, (_, i) => i + 1);
    const nuevos = alternarFavorito(llenos, 999);
    expect(nuevos).toHaveLength(MAX_FAVORITOS);
    expect(nuevos[0]).toBe(999);
  });
});

describe("búsquedas guardadas", () => {
  it("solo URLs del listado: un valor manipulado no se vuelve un link a otro sitio", () => {
    expect(esUrlDeListado("/propiedades")).toBe(true);
    expect(esUrlDeListado("/propiedades?operacion=venta")).toBe(true);
    expect(esUrlDeListado("https://sitio-malo.com/propiedades")).toBe(false);
    expect(esUrlDeListado("//sitio-malo.com")).toBe(false);
    expect(esUrlDeListado("/propiedadesfalsas")).toBe(false);
  });

  it("al leer descarta las que no tienen la forma esperada", () => {
    const crudo = JSON.stringify([
      busqueda("/propiedades?tipo=house"),
      { url: "https://malo.com", titulo: "x", resumen: [], guardadaEl: "" },
      { url: "/propiedades", titulo: 3 },
      "texto",
    ]);
    expect(leerBusquedas(crudo)).toEqual([busqueda("/propiedades?tipo=house")]);
  });

  it("guardar la misma URL la sube en vez de duplicarla", () => {
    const a = busqueda("/propiedades?tipo=house", "A");
    const b = busqueda("/propiedades?tipo=ph", "B");
    const otraVezA = busqueda("/propiedades?tipo=house", "A otra vez");
    expect(guardarBusqueda([a, b], otraVezA)).toEqual([otraVezA, b]);
  });

  it("no guarda una URL que no es del listado", () => {
    expect(guardarBusqueda([], busqueda("https://malo.com"))).toEqual([]);
  });

  it("respeta el tope y se pueden quitar", () => {
    const muchas = Array.from({ length: MAX_BUSQUEDAS }, (_, i) => busqueda(`/propiedades?pagina=${i}`));
    expect(guardarBusqueda(muchas, busqueda("/propiedades?tipo=x"))).toHaveLength(MAX_BUSQUEDAS);
    expect(quitarBusqueda(muchas, "/propiedades?pagina=0")).toHaveLength(MAX_BUSQUEDAS - 1);
  });
});
