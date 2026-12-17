import { parseDataSource, type DataSource } from "./data/data-source";

// Configuración leída una sola vez. Falla con un mensaje que nombra la variable
// que falta, en vez de dejar que un `fetch("undefined/api/v1/...")` explote
// lejos de la causa.
//
// No hay ninguna variable NEXT_PUBLIC_*: TODO pedido a la API sale del server,
// incluido el POST del formulario de consultas, que va por Server Action
// reenviando la IP del visitante. Eso tiene una consecuencia que importa: nada
// de la API queda horneado en el bundle, así que la MISMA imagen vX.Y.Z sirve
// staging y producción cambiando una variable de entorno del contenedor.

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export interface Config {
  // Cuántos proxies hay entre el visitante y este server. Define cuál entrada
  // de X-Forwarded-For es la IP real del visitante: se cuenta desde la
  // derecha, porque las de la izquierda las puede escribir el visitante.
  // Con Dokploy adelante es 1. Si se agrega otro proxy, hay que subirlo.
  trustedProxyHops: number;
  // URL de la API para las lecturas, usada SOLO desde el server. Es variable de
  // runtime, no build-arg: así la misma imagen sirve staging y producción.
  apiUrl: string;
  dataSource: DataSource;
}

function requireUrl(raw: string | undefined, name: string): string {
  if (raw === undefined || raw.trim() === "") {
    throw new ConfigError(`Falta la variable de entorno ${name}.`);
  }
  const value = raw.trim();
  try {
    new URL(value);
  } catch {
    throw new ConfigError(`${name} no es una URL válida: "${value}".`);
  }
  return value.replace(/\/+$/, "");
}

// Un valor inválido no tumba la app: se cae al default seguro de 1 proxy, que
// es la topología real, y se avisa. Quedarse sin formulario por un typo en una
// variable opcional sería peor que el problema.
function proxyHops(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return 1;

  const valor = Number(raw);
  if (!Number.isInteger(valor) || valor < 1) {
    console.warn(
      `[config] TRUSTED_PROXY_HOPS tiene el valor inválido "${raw}"; se usa 1. ` +
        "Tiene que ser un entero >= 1.",
    );
    return 1;
  }

  return valor;
}

let cached: Config | null = null;

export function getConfig(): Config {
  if (cached !== null) return cached;

  const dataSource = parseDataSource(process.env.DATA_SOURCE);

  // Con mocks no hay API a la que apuntar: exigir las URLs obligaría a inventar
  // valores falsos en el .env solo para poder levantar sin backend.
  const trustedProxyHops = proxyHops(process.env.TRUSTED_PROXY_HOPS);

  if (dataSource === "mock") {
    cached = { apiUrl: "http://mock.local", dataSource, trustedProxyHops };
    return cached;
  }

  cached = {
    apiUrl: requireUrl(process.env.API_URL, "API_URL"),
    dataSource,
    trustedProxyHops,
  };

  return cached;
}

// La URL pública del sitio, para las canónicas y el Open Graph: sin una URL
// absoluta, lo que se comparte por WhatsApp no resuelve la imagen.
//
// Se lee APARTE de `getConfig()` a propósito. `getConfig()` exige `DATA_SOURCE`
// y la metadata del layout se evalúa durante el build, que corre SIN variables
// de entorno (ninguna es build-arg): si tirara, no habría build.
//
// Es variable de runtime, así que staging y producción usan la misma imagen con
// distinta URL. Si falta, la metadata sale con URLs relativas en vez de
// romperse: se pierde la imagen al compartir, no la página.
let siteUrlAvisado = false;

export function getSiteUrl(): string | null {
  const raw = process.env.SITE_URL;
  if (raw === undefined || raw.trim() === "") {
    if (!siteUrlAvisado) {
      siteUrlAvisado = true;
      console.warn(
        "[config] Falta SITE_URL: las URLs canónicas y las imágenes de Open Graph " +
          "van a salir relativas. Configurala con la URL pública del sitio.",
      );
    }
    return null;
  }

  try {
    return new URL(raw.trim()).origin;
  } catch {
    console.warn(`[config] SITE_URL no es una URL válida: "${raw}". Se ignora.`);
    return null;
  }
}

// En qué entorno corre el sitio. Lo único que depende de esto es si se invita
// a los buscadores a indexar: staging sirve el MISMO contenido que producción,
// y si se indexa compite con el sitio real por las mismas búsquedas.
//
// Se llama como en la API (`APP_ENV`) para no tener dos nombres para lo mismo.
//
// El default es "no es producción" a propósito: si falta la variable, lo peor
// que pasa es que el sitio no se indexe —se ve en /robots.txt y se arregla
// configurándola—, mientras que el default contrario indexa staging sin que
// nadie se entere hasta que aparece en Google.
export function esProduccion(): boolean {
  return process.env.APP_ENV?.trim().toLowerCase() === "production";
}

// ── Datos de contacto de la inmobiliaria ───────────────────────────────────
//
// Email, WhatsApp, teléfono, dirección, horarios, redes y corredor responsable
// salen de variables de entorno, nunca del código: cambian sin que cambie el
// sitio, y un dato de contacto viejo en el código manda consultas a un número
// que ya no atiende nadie.
//
// Son variables de RUNTIME (sin `NEXT_PUBLIC_`), como `SITE_URL`: la imagen se
// construye sin ellas. Por eso todo componente que las lea tiene que estar
// detrás de `await connection()`; si se prerenderiza, queda horneado el valor
// del build, que es "no hay nada".
//
// Todas son opcionales. Lo que falta o es inválido vuelve `null` (con un aviso
// en el log) y la UI no lo dibuja: es preferible un footer sin teléfono a un
// link de WhatsApp roto.

export interface Contacto {
  email: string | null;
  // Solo dígitos, con código de país: `5492611234567`. Es lo que pide wa.me.
  whatsapp: string | null;
  // Tal cual se lee: "(261) 423-0000".
  telefono: string | null;
  direccion: string | null;
  horarios: string[];
  instagram: string | null;
  facebook: string | null;
  // Los corredores responsables, en orden (hoy hasta dos). Cada uno va
  // completo (nombre y matrícula) o no va: vacío, no se muestra ninguno.
  corredores: Corredor[];
}

export interface Corredor {
  nombre: string;
  matricula: string;
}

export const VARIABLES_DE_CONTACTO = {
  email: "CONTACTO_EMAIL",
  whatsapp: "CONTACTO_WHATSAPP",
  telefono: "CONTACTO_TELEFONO",
  direccion: "CONTACTO_DIRECCION",
  horarios: "CONTACTO_HORARIOS",
  instagram: "CONTACTO_INSTAGRAM",
  facebook: "CONTACTO_FACEBOOK",
  corredorNombre: "CORREDOR_NOMBRE",
  corredorMatricula: "CORREDOR_MATRICULA",
  corredor2Nombre: "CORREDOR_2_NOMBRE",
  corredor2Matricula: "CORREDOR_2_MATRICULA",
} as const;

type Entorno = Record<string, string | undefined>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Pura, para poder testearla sin tocar `process.env`. `avisar` recibe el
// motivo de cada valor descartado.
export function parseContacto(
  entorno: Entorno,
  avisar: (mensaje: string) => void = () => {},
): Contacto {
  const V = VARIABLES_DE_CONTACTO;
  const texto = (clave: string): string | null => {
    const valor = entorno[clave]?.trim();
    return valor === undefined || valor === "" ? null : valor;
  };

  const email = texto(V.email);
  const emailValido = email !== null && EMAIL.test(email) ? email : null;
  if (email !== null && emailValido === null) avisar(`${V.email} no es un email: "${email}"`);

  // Se aceptan espacios, guiones, paréntesis y el "+" inicial, porque así se
  // copia un número; lo que queda tienen que ser 10 a 15 dígitos (E.164).
  const whatsappCrudo = texto(V.whatsapp);
  const whatsappDigitos = whatsappCrudo?.replace(/[\s()+-]/g, "") ?? null;
  const whatsapp =
    whatsappDigitos !== null && /^\d{10,15}$/.test(whatsappDigitos) ? whatsappDigitos : null;
  if (whatsappCrudo !== null && whatsapp === null) {
    avisar(`${V.whatsapp} tiene que ser el número con código de país, por ejemplo 5492611234567: "${whatsappCrudo}"`);
  }

  // Un perfil de red es una URL https entera. Un "@usuario" suelto no es un link.
  const red = (clave: string): string | null => {
    const valor = texto(clave);
    if (valor === null) return null;
    try {
      const url = new URL(valor);
      if (url.protocol === "https:") return url.toString();
    } catch {
      // cae al aviso
    }
    avisar(`${clave} tiene que ser una URL https: "${valor}"`);
    return null;
  };

  // Varios horarios separados por "|": "Lun a vie 9 a 18 h|Sáb 9:30 a 13 h".
  const horarios = (texto(V.horarios) ?? "")
    .split("|")
    .map((horario) => horario.trim())
    .filter((horario) => horario !== "");

  // Cada corredor responsable va completo o no va: un nombre sin matrícula no
  // cumple con lo que exige mostrar el colegio. Son independientes: falta el
  // segundo y el primero se muestra igual.
  const corredor = (claveNombre: string, claveMatricula: string): Corredor | null => {
    const nombre = texto(claveNombre);
    const matricula = texto(claveMatricula);
    if ((nombre === null) !== (matricula === null)) {
      avisar(`${claveNombre} y ${claveMatricula} van juntas: falta una y no se muestra ninguna`);
    }
    return nombre !== null && matricula !== null ? { nombre, matricula } : null;
  };
  const corredores = [
    corredor(V.corredorNombre, V.corredorMatricula),
    corredor(V.corredor2Nombre, V.corredor2Matricula),
  ].filter((c): c is Corredor => c !== null);

  return {
    email: emailValido,
    whatsapp,
    telefono: texto(V.telefono),
    direccion: texto(V.direccion),
    horarios,
    instagram: red(V.instagram),
    facebook: red(V.facebook),
    corredores,
  };
}

// Se lee en cada llamada (es barato) para no cachear un entorno viejo; los
// avisos se dan una sola vez por proceso para no inundar el log.
let contactoAvisado = false;

export function getContacto(): Contacto {
  const avisos: string[] = [];
  const contacto = parseContacto(process.env, (mensaje) => avisos.push(mensaje));
  if (!contactoAvisado && avisos.length > 0) {
    contactoAvisado = true;
    for (const aviso of avisos) console.warn(`[config] ${aviso}. Se ignora.`);
  }
  return contacto;
}

// Solo para los tests: permite releer el entorno.
export function resetConfigCache(): void {
  cached = null;
  siteUrlAvisado = false;
  contactoAvisado = false;
}
