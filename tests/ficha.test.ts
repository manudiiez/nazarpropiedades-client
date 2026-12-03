import { describe, expect, it } from "vitest";
import type { AttributeItem } from "@/lib/domain";
import { destacadosDeLaFicha, etiquetasDeAmenities, mensajeDeConsulta, parrafosDeDescripcion } from "@/lib/format";
import { urlDeTelefono } from "@/lib/contacto";
import { embedDeVideo } from "@/lib/medios";

const attr = (key: string, value: AttributeItem["value"], suffix: string | null = null): AttributeItem => ({
  key,
  value,
  label: key,
  suffix,
  section: null,
});

describe("destacadosDeLaFicha", () => {
  it("arma la fila de cifras en orden fijo, con el sufijo de la API", () => {
    expect(
      destacadosDeLaFicha([
        attr("bathrooms", 2),
        attr("total_area", 620, "m²"),
        attr("covered_area", 420, "m²"),
        attr("bedrooms", 3),
        attr("age", 12, "años"),
      ]),
    ).toEqual([
      { valor: "420 m²", etiqueta: "cubiertos" },
      { valor: "620 m²", etiqueta: "totales" },
      { valor: "3", etiqueta: "dormitorios" },
      { valor: "2", etiqueta: "baños" },
      { valor: "12 años", etiqueta: "antigüedad" },
    ]);
  });

  it("junta las superficies iguales y saltea los ceros", () => {
    expect(
      destacadosDeLaFicha([attr("covered_area", 42, "m²"), attr("total_area", 42, "m²"), attr("bedrooms", 1), attr("garage_capacity", 0)]),
    ).toEqual([
      { valor: "42 m²", etiqueta: "superficie" },
      { valor: "1", etiqueta: "dormitorio" },
    ]);
  });

  it("una antigüedad 0 es a estrenar", () => {
    expect(destacadosDeLaFicha([attr("age", 0, "años")])).toEqual([{ valor: "A estrenar", etiqueta: "antigüedad" }]);
  });

  it("ignora valores que no son números", () => {
    expect(destacadosDeLaFicha([attr("bedrooms", "muchos")])).toEqual([]);
  });
});

describe("parrafosDeDescripcion", () => {
  it("parte por líneas en blanco y descarta lo vacío", () => {
    expect(parrafosDeDescripcion("Uno.\nsigue\n\n  \n\nDos.  \n")).toEqual(["Uno.\nsigue", "Dos."]);
    expect(parrafosDeDescripcion(null)).toEqual([]);
    expect(parrafosDeDescripcion("   ")).toEqual([]);
  });
});

describe("etiquetasDeAmenities", () => {
  it("muestra las que tiene, y el valor cuando no es booleano", () => {
    expect(etiquetasDeAmenities([attr("Pileta", true), attr("Quincho", false), attr("Pisos", 2)])).toEqual(["Pileta", "Pisos · 2"]);
  });
});

describe("mensajeDeConsulta", () => {
  it("lleva el código de la propiedad", () => {
    expect(mensajeDeConsulta({ id: 7 }, "Casa en venta")).toContain("código 7");
    expect(mensajeDeConsulta({ id: 7 }, "Casa en venta", "visita")).toContain("visita");
  });
});

describe("embedDeVideo", () => {
  it("reconoce YouTube y Vimeo", () => {
    expect(embedDeVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0",
    );
    expect(embedDeVideo("https://youtu.be/dQw4w9WgXcQ?t=3")).toContain("/embed/dQw4w9WgXcQ");
    expect(embedDeVideo("https://youtube.com/shorts/dQw4w9WgXcQ")).toContain("/embed/dQw4w9WgXcQ");
    expect(embedDeVideo("https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789?autoplay=1&dnt=1");
  });

  it("no embebe lo desconocido ni lo inválido", () => {
    expect(embedDeVideo(null)).toBeNull();
    expect(embedDeVideo("https://example.com/video.mp4")).toBeNull();
    expect(embedDeVideo("javascript:alert(1)")).toBeNull();
    expect(embedDeVideo("no es una url")).toBeNull();
    expect(embedDeVideo("https://www.youtube.com/watch?v=<script>")).toBeNull();
  });
});

describe("urlDeTelefono", () => {
  it("deja solo los dígitos y el + inicial", () => {
    expect(urlDeTelefono("(261) 423-0000")).toBe("tel:2614230000");
    expect(urlDeTelefono("+54 9 261 423-0000")).toBe("tel:+5492614230000");
  });
});
