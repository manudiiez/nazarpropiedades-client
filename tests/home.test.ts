import { describe, expect, it } from "vitest";
import {
  BUSQUEDAS_FRECUENTES,
  busquedasDisponibles,
  departamentosDestacados,
  type BusquedaFrecuente,
} from "@/lib/contenido/home";
import type { Facets } from "@/lib/domain";

const facets: Facets = {
  total: 10,
  priceRange: {} as Facets["priceRange"],
  features: [],
  conditions: [
    { value: "sale", label: "Venta", count: 8 },
    { value: "rent", label: "Alquiler", count: 0 },
  ],
  propertyTypes: [
    { value: "house", label: "Casa", count: 6 },
    { value: "land", label: "Terreno", count: 0 },
  ],
  provinces: [
    {
      value: "mendoza",
      label: "Mendoza",
      count: 10,
      departments: [
        { value: "capital", label: "Capital", count: 2, zones: [] },
        {
          value: "lujan_de_cuyo",
          label: "Luján de Cuyo",
          count: 7,
          zones: [{ value: "chacras_de_coria", label: "Chacras de Coria", count: 5 }],
        },
        { value: "maipu", label: "Maipú", count: 0, zones: [] },
      ],
    },
  ],
};

const busqueda = (filtros: BusquedaFrecuente["filtros"]): BusquedaFrecuente => ({
  etiqueta: "x",
  filtros,
});

describe("búsquedas frecuentes", () => {
  it("sin facets se ofrecen todas: el link funciona igual", () => {
    expect(busquedasDisponibles(BUSQUEDAS_FRECUENTES, null)).toHaveLength(BUSQUEDAS_FRECUENTES.length);
  });

  it("se esconde la que apunta a un valor sin publicaciones", () => {
    const sinTerrenos = busqueda({ propertyType: ["land"] });
    const sinAlquileres = busqueda({ condition: ["rent"] });
    const casasEnChacras = busqueda({
      propertyType: ["house"],
      province: "mendoza",
      department: ["lujan_de_cuyo"],
      zone: ["chacras_de_coria"],
    });
    expect(busquedasDisponibles([sinTerrenos, sinAlquileres, casasEnChacras], facets)).toEqual([
      casasEnChacras,
    ]);
  });

  it("las amenities no están en facets y no esconden la búsqueda", () => {
    const conPileta = busqueda({ propertyType: ["house"], amenities: ["swimming_pool"] });
    expect(busquedasDisponibles([conPileta], facets)).toEqual([conPileta]);
  });

  it("un slug que facets no conoce se esconde", () => {
    expect(busquedasDisponibles([busqueda({ department: ["no_existe"] })], facets)).toEqual([]);
  });
});

describe("departamentos destacados", () => {
  it("los que más tienen primero, sin ceros y con su provincia", () => {
    expect(departamentosDestacados(facets, 6)).toEqual([
      { value: "lujan_de_cuyo", label: "Luján de Cuyo", count: 7, province: "mendoza" },
      { value: "capital", label: "Capital", count: 2, province: "mendoza" },
    ]);
  });

  it("respeta la cantidad pedida", () => {
    expect(departamentosDestacados(facets, 1)).toHaveLength(1);
  });
});
