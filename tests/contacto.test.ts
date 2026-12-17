import { describe, expect, it } from "vitest";
import { parseContacto, VARIABLES_DE_CONTACTO as V } from "@/lib/config";
import { urlDeComoLlegar, urlDeWhatsapp, whatsappLegible } from "@/lib/contacto";

const completo = {
  [V.email]: "hola@ejemplo.com.ar",
  [V.whatsapp]: "5492611234567",
  [V.telefono]: "(261) 423-0000",
  [V.direccion]: "Calle 123, Ciudad de Mendoza",
  [V.horarios]: "Lun a vie 9 a 18 h|Sáb 9:30 a 13 h",
  [V.instagram]: "https://instagram.com/ejemplo",
  [V.facebook]: "https://facebook.com/ejemplo",
  [V.corredorNombre]: "Nombre Apellido",
  [V.corredorMatricula]: "Mat. CPCI Mendoza N° 1234",
  [V.corredor2Nombre]: "Otra Persona",
  [V.corredor2Matricula]: "300",
};

describe("datos de contacto desde el entorno", () => {
  it("sin variables no hay ningún dato, y no falla", () => {
    expect(parseContacto({})).toEqual({
      email: null,
      whatsapp: null,
      telefono: null,
      direccion: null,
      horarios: [],
      instagram: null,
      facebook: null,
      corredores: [],
    });
  });

  it("lee todas las variables", () => {
    const contacto = parseContacto(completo);
    expect(contacto.email).toBe("hola@ejemplo.com.ar");
    expect(contacto.whatsapp).toBe("5492611234567");
    expect(contacto.horarios).toEqual(["Lun a vie 9 a 18 h", "Sáb 9:30 a 13 h"]);
    expect(contacto.corredores).toEqual([
      { nombre: "Nombre Apellido", matricula: "Mat. CPCI Mendoza N° 1234" },
      { nombre: "Otra Persona", matricula: "300" },
    ]);
  });

  it("vacío o solo espacios es lo mismo que ausente", () => {
    expect(parseContacto({ [V.email]: "   ", [V.horarios]: " | " })).toMatchObject({ email: null, horarios: [] });
  });

  it("el WhatsApp acepta el número como se copia, y queda en dígitos", () => {
    expect(parseContacto({ [V.whatsapp]: "+54 9 (261) 123-4567" }).whatsapp).toBe("5492611234567");
  });

  it.each([
    ["con letras", "54926112345ab"],
    ["demasiado corto", "123456"],
  ])("un WhatsApp inválido (%s) se descarta con aviso, en vez de armar un link roto", (_caso, valor) => {
    const avisos: string[] = [];
    expect(parseContacto({ [V.whatsapp]: valor }, (m) => avisos.push(m)).whatsapp).toBeNull();
    expect(avisos.join()).toMatch(V.whatsapp);
  });

  it("un email inválido se descarta con aviso", () => {
    const avisos: string[] = [];
    expect(parseContacto({ [V.email]: "hola-sin-arroba" }, (m) => avisos.push(m)).email).toBeNull();
    expect(avisos).toHaveLength(1);
  });

  it("las redes tienen que ser URLs https", () => {
    const avisos: string[] = [];
    const contacto = parseContacto(
      { [V.instagram]: "@ejemplo", [V.facebook]: "http://facebook.com/ejemplo" },
      (m) => avisos.push(m),
    );
    expect(contacto.instagram).toBeNull();
    expect(contacto.facebook).toBeNull();
    expect(avisos).toHaveLength(2);
  });

  it("el corredor va completo o no va", () => {
    const avisos: string[] = [];
    const contacto = parseContacto({ [V.corredorNombre]: "Nombre Apellido" }, (m) => avisos.push(m));
    expect(contacto.corredores).toEqual([]);
    expect(avisos.join()).toMatch(V.corredorMatricula);
  });

  it("el segundo corredor es opcional e independiente del primero", () => {
    const solo2 = parseContacto({ [V.corredor2Nombre]: "Otra Persona", [V.corredor2Matricula]: "300" });
    expect(solo2.corredores).toEqual([{ nombre: "Otra Persona", matricula: "300" }]);

    const avisos: string[] = [];
    const incompleto = parseContacto(
      { [V.corredorNombre]: "Nombre Apellido", [V.corredorMatricula]: "217", [V.corredor2Nombre]: "Otra Persona" },
      (m) => avisos.push(m),
    );
    expect(incompleto.corredores).toEqual([{ nombre: "Nombre Apellido", matricula: "217" }]);
    expect(avisos.join()).toMatch(V.corredor2Matricula);
  });
});

describe("links de WhatsApp", () => {
  it("sin número lleva a /contacto, nunca a un wa.me roto", () => {
    expect(urlDeWhatsapp(null)).toBe("/contacto");
  });

  it("con número arma el link de wa.me y codifica el mensaje", () => {
    expect(urlDeWhatsapp("5492611234567", "Hola, ¿sigue disponible?")).toBe(
      "https://wa.me/5492611234567?text=Hola%2C%20%C2%BFsigue%20disponible%3F",
    );
  });

  it("se muestra legible", () => {
    expect(whatsappLegible("5492611234567")).toBe("+54 9 261 123-4567");
    // Buenos Aires: característica de 2 dígitos. No se agrupa a ciegas.
    expect(whatsappLegible("5491112345678")).toBe("+5491112345678");
  });
});

describe("cómo llegar", () => {
  it("busca la dirección en Google Maps, codificada", () => {
    expect(urlDeComoLlegar(" Av. San Martín 1234, Mendoza ")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Av.%20San%20Mart%C3%ADn%201234%2C%20Mendoza",
    );
  });
});
