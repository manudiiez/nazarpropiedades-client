import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import type { Contacto } from "@/lib/config";
import type { AttributeItem, Listing } from "@/lib/domain";
import { idDePropiedadDesdeParam, urlDelPdfDePropiedad } from "@/lib/format";
import { esFotoDeR2 } from "@/lib/imagenes-remotas";
import { DocumentoDeLaPropiedad } from "@/lib/pdf/documento";
import { modeloDelPdf, nombreDeArchivo, ubicacionPublicable } from "@/lib/pdf/modelo";
import { qrDeLaFicha } from "@/lib/pdf/qr";

// El PDF de la ficha (issue #88). Lo que decide qué se muestra está en el
// modelo, que es puro: ahí van casi todos los casos. El documento se prueba
// una vez de punta a punta para saber que react-pdf lo arma.

const ficha = (parcial: Partial<Listing> = {}): Listing =>
  ({
    id: 7,
    propertyType: "house",
    propertyTypeLabel: "Casa",
    condition: "sale",
    conditionLabel: "Venta",
    price: { amount: 320000, currency: "USD" },
    expenses: null,
    createdAt: new Date("2026-11-20T14:00:00.000Z"),
    title: null,
    description: null,
    photos: [],
    attributes: [],
    amenities: [],
    nearbyZones: [],
    siblingListings: [],
    videoUrl: null,
    tour360Url: null,
    status: "active",
    map: { showMap: false, latitude: null, longitude: null },
    location: {
      province: "mendoza",
      provinceLabel: "Mendoza",
      department: "lujan_de_cuyo",
      departmentLabel: "Luján de Cuyo",
      zone: "chacras_de_coria",
      zoneLabel: "Chacras de Coria",
      neighborhoodOrStreet: "Viamonte",
      fullAddress: "Viamonte 2300, Chacras de Coria, Luján de Cuyo, Mendoza",
    },
    ...parcial,
  }) as Listing;

const SIN_CONTACTO: Contacto = {
  email: null,
  whatsapp: null,
  telefono: null,
  direccion: null,
  horarios: [],
  instagram: null,
  facebook: null,
  corredores: [],
};

const attr = (key: string, value: AttributeItem["value"], section: string | null, suffix: string | null = null): AttributeItem => ({
  key,
  value,
  label: key,
  suffix,
  section,
});

describe("modeloDelPdf", () => {
  it("un alquiler lleva 'por mes', como en la ficha", () => {
    const modelo = modeloDelPdf(
      ficha({ condition: "rent", conditionLabel: "Alquiler", price: { amount: 450000, currency: "ARS" } }),
      SIN_CONTACTO,
      null,
    );
    expect(modelo.precio).toBe("$ 450.000");
    expect(modelo.periodo).toBe("por mes");
  });

  it("un precio en 0 dice 'Consultar precio'", () => {
    expect(modeloDelPdf(ficha({ price: { amount: 0, currency: "USD" } }), SIN_CONTACTO, null).precio).toBe("Consultar precio");
  });

  it("sin SITE_URL no hay link para el QR", () => {
    const modelo = modeloDelPdf(ficha(), SIN_CONTACTO, null);
    expect(modelo.urlDeLaFicha).toBeNull();
    expect(modelo.urlVisible).toBeNull();
  });

  it("con SITE_URL el QR lleva a la URL canónica de la ficha", () => {
    const modelo = modeloDelPdf(ficha(), SIN_CONTACTO, "https://nazarpropiedades.com.ar");
    expect(modelo.urlDeLaFicha).toBe("https://nazarpropiedades.com.ar/propiedad/7/casa-en-venta-en-chacras-de-coria");
    // Impreso va el link corto: la ficha lo redirige al canónico.
    expect(modelo.urlVisible).toBe("nazarpropiedades.com.ar/propiedad/7");
  });

  it("el tipo y la operación van primero en las características generales", () => {
    const modelo = modeloDelPdf(
      ficha({ attributes: [attr("age", 12, "general", "años"), attr("bedrooms", 3, "rooms")] }),
      SIN_CONTACTO,
      null,
    );
    expect(modelo.caracteristicas.map((g) => g.titulo)).toEqual(["Características generales", "Ambientes"]);
    expect(modelo.caracteristicas[0].filas).toEqual([
      { etiqueta: "Tipo", valor: "Casa" },
      { etiqueta: "Operación", valor: "Venta" },
      { etiqueta: "age", valor: "12 años" },
    ]);
  });

  it("sin sección general, el tipo y la operación arman la suya", () => {
    const modelo = modeloDelPdf(ficha({ attributes: [attr("bedrooms", 3, "rooms")] }), SIN_CONTACTO, null);
    expect(modelo.caracteristicas.map((g) => g.titulo)).toEqual(["Características generales", "Ambientes"]);
  });

  it("el pie usa un solo número, como el footer, y el corredor completo", () => {
    const modelo = modeloDelPdf(
      ficha(),
      {
        ...SIN_CONTACTO,
        whatsapp: "5492611234567",
        telefono: "(261) 423-0000",
        email: "hola@example.com",
        corredores: [{ nombre: "Liliana Nazar", matricula: "217" }],
      },
      null,
    );
    expect(modelo.contacto.lineas).toEqual(["Número: +54 9 261 123-4567 · hola@example.com"]);
    expect(modelo.contacto.corredor).toBe("Corredor responsable: Liliana Nazar · Matrícula 217");
  });

  it("con dos corredores, los dos en una línea, cada uno con su matrícula", () => {
    const modelo = modeloDelPdf(
      ficha(),
      {
        ...SIN_CONTACTO,
        corredores: [
          { nombre: "Liliana Nazar", matricula: "217" },
          { nombre: "María José Diez de Oñate", matricula: "300" },
        ],
      },
      null,
    );
    expect(modelo.contacto.corredor).toBe(
      "Corredores responsables: Liliana Nazar (Mat. 217) y María José Diez de Oñate (Mat. 300)",
    );
  });

  it("sin datos de contacto, el pie no dibuja líneas vacías", () => {
    expect(modeloDelPdf(ficha(), SIN_CONTACTO, null).contacto).toEqual({ lineas: [], corredor: null });
  });
});

describe("ubicacionPublicable", () => {
  it("con showMap: false no publica la dirección exacta aunque haya coordenadas", () => {
    const listing = ficha({ map: { showMap: false, latitude: -32.97, longitude: -68.88 } });
    expect(ubicacionPublicable(listing)).toBe("Viamonte, Chacras de Coria, Luján de Cuyo");
  });

  it("con mapa publicado, la dirección completa", () => {
    const listing = ficha({ map: { showMap: true, latitude: -32.97, longitude: -68.88 } });
    expect(ubicacionPublicable(listing)).toBe("Viamonte 2300, Chacras de Coria, Luján de Cuyo, Mendoza");
  });

  it("showMap sin coordenadas tampoco es un mapa publicado", () => {
    const listing = ficha({ map: { showMap: true, latitude: null, longitude: null } });
    expect(ubicacionPublicable(listing)).toBe("Viamonte, Chacras de Coria, Luján de Cuyo");
  });
});

describe("nombre y ruta del PDF", () => {
  it("el archivo lleva el código y el slug, solo ASCII", () => {
    expect(nombreDeArchivo(ficha())).toBe("nazar-propiedades-7-casa-en-venta-en-chacras-de-coria.pdf");
    expect(nombreDeArchivo(ficha())).toMatch(/^[\x20-\x7e]+$/);
  });

  it("la ruta del PDF y el id de la URL", () => {
    expect(urlDelPdfDePropiedad(42)).toBe("/propiedad/42/ficha.pdf");
    expect(idDePropiedadDesdeParam("42")).toBe(42);
    expect(idDePropiedadDesdeParam("0")).toBeNull();
    expect(idDePropiedadDesdeParam("casa-linda")).toBeNull();
    expect(idDePropiedadDesdeParam("1e3")).toBeNull();
  });
});

describe("esFotoDeR2", () => {
  const r2 = "https://pub-e1d8737c1ea34b73bd2fa3a6728b0423.r2.dev";

  it("acepta las fotos del bucket en los tres entornos", () => {
    for (const entorno of ["production", "development", "local"]) {
      expect(esFotoDeR2(`${r2}/${entorno}/properties/7/foto_1400w_display.webp`)).toBe(true);
    }
  });

  it("rechaza todo lo demás: el server no sale a buscar cualquier URL", () => {
    expect(esFotoDeR2("https://otro-host.example/production/properties/7/a.webp")).toBe(false);
    expect(esFotoDeR2(`${r2.replace("https", "http")}/production/properties/7/a.webp`)).toBe(false);
    expect(esFotoDeR2(`${r2}/production/properties/7/a.webp?x=1`)).toBe(false);
    expect(esFotoDeR2(`${r2}/otra-cosa/7/a.webp`)).toBe(false);
    expect(esFotoDeR2(`${r2}:8443/production/properties/7/a.webp`)).toBe(false);
    expect(esFotoDeR2("no es una url")).toBe(false);
  });
});

describe("DocumentoDeLaPropiedad", () => {
  it("react-pdf arma el documento, con QR y varias páginas", async () => {
    const modelo = modeloDelPdf(
      ficha({
        description: Array.from({ length: 30 }, (_, i) => `Párrafo ${i + 1} de la descripción.`).join("\n\n"),
        attributes: [attr("bedrooms", 3, "rooms"), attr("total_area", 450, "dimensions", "m²")],
        amenities: [attr("pool", true, null)],
      }),
      SIN_CONTACTO,
      "https://nazarpropiedades.com.ar",
    );
    const pdf = await renderToBuffer(
      createElement(DocumentoDeLaPropiedad, {
        modelo,
        logo: readFileSync("public/nazar-logo.png"),
        qr: await qrDeLaFicha(modelo.urlDeLaFicha!),
        portada: null,
        galeria: [],
      }) as Parameters<typeof renderToBuffer>[0],
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    // Portada + la descripción que sigue + características.
    const paginas = /\/Type \/Pages[\s\S]*?\/Count (\d+)/.exec(pdf.toString("latin1"));
    expect(Number(paginas?.[1])).toBeGreaterThanOrEqual(3);
  });
});
