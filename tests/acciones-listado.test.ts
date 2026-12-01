import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarPagina, propiedadesFavoritas } from "@/lib/actions/listado";
import { resetConfigCache } from "@/lib/config";
import { searchListings } from "@/lib/data/queries";

// Las Server Actions que llama el navegador: "Cargar más" y los favoritos.
// Contra la implementación mock (sin red). Todo lo que reciben lo escribe el
// visitante, así que lo que importa es que lo inválido no pase.

const original = process.env.DATA_SOURCE;
beforeAll(() => {
  process.env.DATA_SOURCE = "mock";
  resetConfigCache();
});
afterAll(() => {
  process.env.DATA_SOURCE = original;
  resetConfigCache();
});

describe("cargarPagina", () => {
  it.each([1, 0, -3, 1.5, 100000])("rechaza la página %s", async (pagina) => {
    expect(await cargarPagina("", pagina)).toMatchObject({ ok: false });
  });

  it("devuelve la página pedida de la misma búsqueda", async () => {
    const resultado = await cargarPagina("operacion=venta", 2);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const primera = await searchListings({ condition: ["sale"] }, { page: 1, limit: 12 });
    expect(primera.ok && resultado.total).toBe(primera.ok ? primera.data.total : 0);
  });

  it("una query inválida se ignora como en la URL, no falla", async () => {
    const resultado = await cargarPagina("tipo=no-existe&precio_min=abc", 2);
    expect(resultado.ok).toBe(true);
  });
});

describe("propiedadesFavoritas", () => {
  it("descarta ids inválidos y lo que no es una lista", async () => {
    expect(await propiedadesFavoritas([-1, 0, 1.5])).toEqual([]);
    expect(await propiedadesFavoritas("1,2" as unknown as number[])).toEqual([]);
  });

  it("respeta el orden en que se guardaron y omite las que no existen", async () => {
    const todas = await searchListings({}, { page: 1, limit: 12 });
    if (!todas.ok || todas.data.items.length < 2) return;
    const [a, b] = todas.data.items;
    const favoritas = await propiedadesFavoritas([b.id, 999999, a.id]);
    expect(favoritas.map((p) => p.id)).toEqual([b.id, a.id]);
  });
});
