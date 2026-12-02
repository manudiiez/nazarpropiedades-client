import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetConfigCache } from "@/lib/config";
import { filtersToMapQuery, filtersToQuery } from "@/lib/data/http/filters-to-query";
import { mapMapPoints } from "@/lib/data/http/mappers";
import { puntoPublicado } from "@/lib/data/mock/filtering";
import { getMapPoints, searchListings } from "@/lib/data/queries";
import { areaAUrl, filtrosDesdeSearchParams, searchParamsDesdeFiltros } from "@/lib/filters";
import { debeIndexar } from "@/lib/seo";
import listings from "@/lib/data/mock/fixtures/listings.json";

// Lo que se agregó con el issue API #44: mapa, características, expensas,
// superficie cubierta, área del mapa y orden por superficie.

const catalogo = { features: [{ value: "mortgage_eligible", label: "Apto Crédito Hipotecario", section: "sale_options" }] };

describe("URL de los filtros nuevos", () => {
  it("ida y vuelta", () => {
    const filtros = {
      features: ["mortgage_eligible"],
      coveredAreaMin: 80,
      coveredAreaMax: 200,
      expensesMax: 90000,
      expensesCurrency: "ARS" as const,
      area: { latMin: -32.95, latMax: -32.85, lngMin: -68.9, lngMax: -68.8 },
      sort: "mayor_superficie" as const,
    };
    const url = searchParamsDesdeFiltros(filtros);
    expect(url.get("area")).toBe("-32.95,-68.9,-32.85,-68.8");
    expect(filtrosDesdeSearchParams(url, catalogo).filtros).toEqual(filtros);
  });

  it("una característica que no está en el catálogo se descarta", () => {
    const { filtros, descartados } = filtrosDesdeSearchParams(new URLSearchParams("caracteristicas=apto_profesional"), catalogo);
    expect(filtros.features).toBeUndefined();
    expect(descartados).toEqual([{ param: "caracteristicas", valor: "apto_profesional", motivo: "desconocido" }]);
  });

  it.each([
    ["tres números", "-32,-68,-31"],
    ["sur al norte del norte", "-32,-69,-33,-68"],
    ["fuera de rango", "-95,-69,-32,-68"],
    ["texto", "a,b,c,d"],
  ])("un área inválida (%s) se descarta", (_caso, valor) => {
    const { filtros } = filtrosDesdeSearchParams(new URLSearchParams({ area: valor }));
    expect(filtros.area).toBeUndefined();
  });

  it("la moneda de expensas sola no viaja: sin monto no filtra nada", () => {
    expect(searchParamsDesdeFiltros({ expensesCurrency: "USD" }).toString()).toBe("");
  });

  it("la moneda de expensas sin monto se descarta al leer la URL", () => {
    expect(filtrosDesdeSearchParams(new URLSearchParams("expensas_moneda=usd")).filtros.expensesCurrency).toBeUndefined();
  });

  it("el área se redondea a 4 decimales", () => {
    expect(areaAUrl({ latMin: -32.123456, lngMin: -68.987654, latMax: -32, lngMax: -68 })).toBe("-32.1235,-68.9877,-32,-68");
  });

  it("los filtros nuevos no se indexan", () => {
    expect(debeIndexar({ filtros: { features: ["mortgage_eligible"] }, pagina: 1 })).toBe(false);
    expect(debeIndexar({ filtros: { area: { latMin: 0, latMax: 1, lngMin: 0, lngMax: 1 } }, pagina: 1 })).toBe(false);
  });
});

describe("traducción a la API", () => {
  it("manda los cuatro bordes del área juntos y la moneda solo con monto", () => {
    const query = filtersToQuery({ area: { latMin: -33, latMax: -32, lngMin: -69, lngMax: -68 }, expensesCurrency: "USD" });
    expect(query).toMatchObject({ lat_min: -33, lat_max: -32, lng_min: -69, lng_max: -68 });
    expect(query.expenses_currency).toBeUndefined();
  });

  it("el mapa no manda orden", () => {
    expect(filtersToMapQuery({ sort: "mayor_precio" }).sort).toBeUndefined();
  });
});

describe("puntos del mapa", () => {
  it("un punto con forma rota se descarta sin tirar el resto", () => {
    const puntos = mapMapPoints([
      { id: 1, latitude: -32.9, longitude: -68.8, precision: "exact", map_range: null, price: "100.00", currency: "USD", property_type: "house", condition: "sale" },
      { id: 2, latitude: "no", longitude: -68.8, precision: "exact", price: "1", currency: "USD", property_type: "house", condition: "sale" },
    ]);
    expect(puntos.map((p) => p.id)).toEqual([1]);
  });

  // La regla que importa: en modo área, la coordenada real no sale nunca.
  it("el mock nunca publica la coordenada real de una propiedad en modo área", () => {
    for (const listing of listings as Record<string, unknown>[]) {
      const punto = puntoPublicado(listing);
      if (listing.show_map !== true || listing.latitude == null) {
        expect(punto).toBeNull();
        continue;
      }
      if (listing.map_mode === "exact") {
        expect(punto).toMatchObject({ latitude: listing.latitude, longitude: listing.longitude, precision: "exact" });
      } else {
        expect(punto?.precision).toBe("approx");
        expect(punto?.latitude).not.toBe(listing.latitude);
        expect(punto?.longitude).not.toBe(listing.longitude);
      }
    }
  });
});

describe("implementación mock", () => {
  const original = process.env.DATA_SOURCE;
  beforeAll(() => {
    process.env.DATA_SOURCE = "mock";
    resetConfigCache();
  });
  afterAll(() => {
    process.env.DATA_SOURCE = original;
    resetConfigCache();
  });

  it("el mapa trae solo las propiedades con coordenada publicable", async () => {
    const puntos = await getMapPoints({});
    expect(puntos.ok).toBe(true);
    if (!puntos.ok) return;
    const conMapa = (listings as Record<string, unknown>[]).filter((l) => l.show_map === true && l.latitude != null);
    expect(puntos.data.map((p) => p.id).sort()).toEqual(conMapa.map((l) => l.id).sort());
  });

  it("con área, una propiedad sin coordenada publicable queda afuera de la lista", async () => {
    const todo = { latMin: -90, latMax: 90, lngMin: -180, lngMax: 180 };
    const [sinArea, conArea] = await Promise.all([searchListings({}), searchListings({ area: todo })]);
    if (!sinArea.ok || !conArea.ok) throw new Error("falló la búsqueda mock");
    expect(conArea.data.total).toBeLessThan(sinArea.data.total);
  });

  it("filtra por característica", async () => {
    const resultado = await searchListings({ features: ["mortgage_eligible"] });
    if (!resultado.ok) throw new Error("falló la búsqueda mock");
    expect(resultado.data.items.map((p) => p.id).sort()).toEqual([1, 2]);
  });

  it("la tarjeta sabe cuántas fotos hay", async () => {
    const resultado = await searchListings({});
    if (!resultado.ok) throw new Error("falló la búsqueda mock");
    expect(resultado.data.items.every((p) => p.photoCount !== null)).toBe(true);
  });
});
