import Link from "next/link";
import { connection } from "next/server";
import { BOTON, LINK } from "@/components/ui/estilos";
import { IconoCheck, IconoSiguiente, IconoUbicacion, IconoWhatsapp } from "@/components/ui/iconos";
import { getContacto } from "@/lib/config";
import { urlDeComoLlegar, urlDeTelefono, urlDeWhatsapp, whatsappLegible } from "@/lib/contacto";
import { CONSULTA_ENVIADA, PARAM_CONSULTA } from "@/lib/forms/consulta";
import { RUTA_CONTACTO } from "@/lib/forms/contacto";
import { FormularioDeContacto } from "./formulario-de-contacto";

// Las piezas de /contacto. Todo dato de contacto sale de `getContacto()`
// (variables de entorno de runtime), así que lo que lo lee va detrás de
// `connection()` y la página lo pone en un `<Suspense>`: prerenderizado,
// quedaría horneado sin datos, porque el build corre sin variables.
//
// Lo que no está configurado no se dibuja: un "[Dirección]" o un renglón sin
// valor parece un sitio a medio hacer.

const MENSAJE_DE_WHATSAPP = "Hola, quería hacerles una consulta.";

// El ancla de la oficina: el renglón "Oficina" de los canales lleva ahí.
const ID_OFICINA = "oficina";

type Query = Promise<Record<string, string | string[] | undefined>>;

interface Canal {
  etiqueta: string;
  valor: string;
  detalle: string | null;
  href: string;
  // WhatsApp ya es el botón grande de arriba; en mobile no se repite.
  soloDesktop?: boolean;
}

// El botón de WhatsApp y la lista de canales (WhatsApp, teléfono, email,
// oficina). Mobile: renglones con flecha, como links de una lista. Desktop: la
// etiqueta en una columna de 140px y el dato al lado.
export async function Canales() {
  await connection();
  const { whatsapp, telefono, email, direccion, horarios } = getContacto();

  const canales: Canal[] = [];
  if (whatsapp !== null) {
    canales.push({
      etiqueta: "WhatsApp",
      valor: whatsappLegible(whatsapp),
      detalle: "Respuesta en el día",
      href: urlDeWhatsapp(whatsapp, MENSAJE_DE_WHATSAPP),
      soloDesktop: true,
    });
  }
  if (telefono !== null) {
    canales.push({
      etiqueta: "Teléfono",
      valor: telefono,
      detalle: horarios.length === 0 ? null : horarios.join(" · "),
      href: urlDeTelefono(telefono),
    });
  }
  if (email !== null) {
    canales.push({ etiqueta: "Email", valor: email, detalle: "Para enviar documentación", href: `mailto:${email}` });
  }
  if (direccion !== null) {
    canales.push({ etiqueta: "Oficina", valor: direccion, detalle: "Horarios y cómo llegar", href: `#${ID_OFICINA}` });
  }

  return (
    <>
      {/* Sin número no hay botón: el link de respaldo de `urlDeWhatsapp` es
          esta misma página. Envuelto: el ancho no se pisa sobre BOTON. */}
      {whatsapp === null ? null : (
        <div className="flex flex-col">
          <a href={urlDeWhatsapp(whatsapp, MENSAJE_DE_WHATSAPP)} className={`${BOTON.oscuro} gap-2.5`}>
            <IconoWhatsapp className="size-5 text-whatsapp" />
            Escribinos por WhatsApp
          </a>
        </div>
      )}

      {canales.length === 0 ? null : (
        <ul className="flex flex-col">
          {canales.map((canal) => (
            <li key={canal.etiqueta} className={canal.soloDesktop ? "hidden lg:block" : undefined}>
              <a
                href={canal.href}
                className="group flex min-h-18 items-center justify-between gap-3 border-t border-ink py-3 lg:items-start lg:justify-start lg:gap-6 lg:py-5.5"
              >
                <span className="flex min-w-0 flex-col gap-0.5 lg:contents">
                  <span className="text-caption tracking-wide text-ink-soft lg:w-35 lg:flex-none lg:pt-0.75 lg:text-ui">
                    {canal.etiqueta}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-lead break-words group-hover:text-accent lg:text-title">{canal.valor}</span>
                    {canal.detalle === null ? null : (
                      <span className="text-small text-ink-soft lg:text-ui">{canal.detalle}</span>
                    )}
                  </span>
                </span>
                <IconoSiguiente className="size-4.5 flex-none text-ink-soft lg:hidden" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// El formulario con su título. Exportado porque también es el fallback de la
// cáscara.
export function ConsultaNueva() {
  return (
    <div className="flex flex-col gap-4 lg:gap-5.5">
      <div className="flex flex-col gap-1 lg:gap-1.5">
        <h2 className="text-heading-sm font-light lg:text-heading">Dejanos tu consulta</h2>
        <p className="text-ui text-ink-soft lg:text-body">Te respondemos en el día.</p>
      </div>
      <FormularioDeContacto />
    </div>
  );
}

// El formulario, o la confirmación si la página vuelve del redirect con
// `?consulta=enviada`.
export async function Consulta({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  if (query[PARAM_CONSULTA] === CONSULTA_ENVIADA) return <ConsultaRecibida />;
  return <ConsultaNueva />;
}

// `role="status"` para que el lector de pantalla anuncie el cambio.
function ConsultaRecibida() {
  return (
    <section role="status" className="flex flex-col items-start gap-3 py-4 lg:gap-3.5 lg:py-10">
      <span className="flex size-13 items-center justify-center rounded-full bg-canvas lg:size-14">
        <IconoCheck className="size-6 lg:size-6.5" />
      </span>
      <h2 className="text-heading-sm font-light lg:text-heading">Recibimos tu consulta</h2>
      <p className="text-body text-ink-soft lg:text-body-lg">Te escribimos por WhatsApp en el día.</p>
      {/* La confirmación vive en la URL: sin este link, el formulario no
          vuelve hasta editar la dirección a mano. */}
      <Link href={RUTA_CONTACTO} className={`${LINK} py-2.5 text-ui font-medium`}>
        Enviar otra consulta
      </Link>
    </section>
  );
}

// "La oficina": dirección, horarios y "Cómo llegar".
//
// El diseño pone al lado un mapa ilustrativo (un dibujo, no la ubicación). No
// se dibuja: no hay coordenadas de la oficina, y un pin en un lugar inventado
// es justo lo que no tiene que mostrar un mapa. "Cómo llegar" abre la
// búsqueda de la dirección en Google Maps.
export async function Oficina() {
  await connection();
  const { direccion, horarios } = getContacto();
  // Sin dirección no hay oficina: los horarios solos ("Atención 24/7") ya
  // salen como detalle del canal de teléfono.
  if (direccion === null) return null;

  return (
    <section
      id={ID_OFICINA}
      aria-labelledby="titulo-oficina"
      className="flex scroll-mt-6 flex-col gap-3.5 bg-surface px-5 pt-5.5 pb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:p-12"
    >
      <div className="flex flex-col gap-3.5 lg:gap-5.5">
        <h2 id="titulo-oficina" className="text-title-lg font-light lg:text-heading">
          La oficina
        </h2>
        {direccion === null ? null : (
          <address className="text-body-lg not-italic lg:text-lead">{direccion}</address>
        )}
        {horarios.length === 0 ? null : (
          <ul className="flex flex-col gap-0.5 text-ui text-ink-soft lg:gap-1 lg:text-body">
            {horarios.map((horario) => (
              <li key={horario}>{horario}</li>
            ))}
          </ul>
        )}
      </div>
      {/* Envuelto: a todo el ancho en mobile sin pisar el ancho de BOTON. */}
      {direccion === null ? null : (
        <div className="flex flex-col lg:flex-none">
          <a
            href={urlDeComoLlegar(direccion)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BOTON.contorno} gap-2.5`}
          >
            <IconoUbicacion />
            Cómo llegar
          </a>
        </div>
      )}
    </section>
  );
}
