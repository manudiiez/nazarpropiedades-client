import Link from "next/link";
import { ConsultaEnviada } from "@/components/consulta-enviada";
import { FormularioDeConsulta } from "@/components/formulario-de-consulta";
import { EnlaceDeWhatsapp } from "@/components/layout/enlace-de-whatsapp";
import { IconoDescargar, IconoTelefono, IconoWhatsapp } from "@/components/ui/iconos";
import { LINK } from "@/components/ui/estilos";
import { urlDelPdfDePropiedad } from "@/lib/format";

// Cómo se consulta por la propiedad. Dos piezas:
//
// - `ContactoDeLaFicha`: el panel. En desktop es la columna fija de la
//   derecha (WhatsApp, visita, llamar y el formulario); en mobile, solo el
//   formulario en medio de la página, porque las otras acciones van en la
//   barra de abajo.
// - `BarraDeContacto`: la barra fija de abajo en mobile.
//
// "Coordinar visita" es un link a esta misma ficha con `?motivo=visita`: el
// formulario arranca con el mensaje de visita. Funciona sin JavaScript. El
// teléfono sale de `CONTACTO_TELEFONO` (`urlDeLlamada` es su `tel:`); sin él, no
// hay botón de llamar.
//
// "Descargar la ficha en PDF" cierra el panel en todos los anchos: es un link
// común (`download`), así que anda sin JavaScript (issue #88).

export const ANCLA_DE_CONSULTA = "consulta";

const SECUNDARIO =
  "flex items-center justify-center gap-2 border bg-surface text-ui font-medium text-ink hover:border-ink hover:bg-ink hover:text-white";

export function ContactoDeLaFicha({
  listingId,
  url,
  urlDeVisita,
  urlDeLlamada,
  mensajeDeWhatsapp,
  mensajeInicial,
  consultaEnviada,
}: {
  listingId: number;
  url: string;
  urlDeVisita: string;
  urlDeLlamada: string | null;
  mensajeDeWhatsapp: string;
  mensajeInicial: string;
  consultaEnviada: boolean;
}) {
  return (
    <aside
      id={ANCLA_DE_CONSULTA}
      aria-label="Consultar por esta propiedad"
      // Fijo mientras se baja por la información. En una pantalla baja (una
      // notebook de 768px) el panel no entra entero: el alto se limita a la
      // pantalla menos el margen de arriba y abajo, y adentro scrollea, para
      // que el botón de enviar nunca quede inalcanzable.
      className="flex scroll-mt-6 flex-col gap-4.5 border border-line bg-surface px-4 py-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-(--spacing(12)))] lg:overflow-y-auto lg:p-7"
    >
      <div className="hidden flex-col gap-1 lg:flex">
        <h2 className="text-title-sm font-medium">¿Te interesa esta propiedad?</h2>
        {/* TODO: confirmar con la inmobiliaria el tiempo de respuesta. */}
        <p className="text-ui leading-normal text-ink-soft">Te respondemos en el día, de lunes a sábado.</p>
      </div>

      <div className="hidden flex-col gap-2 lg:flex">
        <EnlaceDeWhatsapp
          mensaje={mensajeDeWhatsapp}
          className="flex h-13 items-center justify-center gap-2.5 bg-accent text-body font-medium text-white hover:bg-accent/90"
        >
          <IconoWhatsapp className="size-5" />
          Consultar por WhatsApp
        </EnlaceDeWhatsapp>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={urlDeVisita}
            className={`${SECUNDARIO} h-11.5 border-ink ${urlDeLlamada === null ? "col-span-2" : ""}`}
          >
            Coordinar visita
          </Link>
          {urlDeLlamada === null ? null : (
            <a href={urlDeLlamada} className={`${SECUNDARIO} h-11.5 border-line`}>
              <IconoTelefono className="size-4" />
              Llamar
            </a>
          )}
        </div>
      </div>

      <p className="hidden items-center gap-3 text-caption text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line lg:flex">
        o dejanos tus datos
      </p>

      {consultaEnviada ? (
        <ConsultaEnviada volverA={url} />
      ) : (
        <>
          <h2 className="text-lead font-medium lg:hidden">¿Preferís que te llamemos?</h2>
          {/* `key`: el mensaje cambia con "Coordinar visita", y el textarea
              no controlado solo toma su valor inicial al montarse. */}
          <FormularioDeConsulta
            key={mensajeInicial}
            fuente="propiedad_individual"
            listingId={listingId}
            titulo={null}
            mensajeInicial={mensajeInicial}
            volverA={url}
          />
        </>
      )}

      <a
        href={urlDelPdfDePropiedad(listingId)}
        download
        className={`${LINK} flex items-center justify-center gap-2 border-t border-line pt-4 text-ui text-ink-soft`}
      >
        <IconoDescargar />
        Descargar la ficha en PDF
      </a>
    </aside>
  );
}

export function BarraDeContacto({
  urlDeVisita,
  urlDeLlamada,
  mensajeDeWhatsapp,
}: {
  urlDeVisita: string;
  urlDeLlamada: string | null;
  mensajeDeWhatsapp: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-surface px-4 pt-2.5 pb-4 shadow-bar lg:hidden">
      {urlDeLlamada === null ? null : (
        <a href={urlDeLlamada} aria-label="Llamar" className={`${SECUNDARIO} size-13 flex-none border-ink`}>
          <IconoTelefono />
        </a>
      )}
      <Link href={urlDeVisita} className={`${SECUNDARIO} h-13 flex-1 border-ink`}>
        Visitar
      </Link>
      <EnlaceDeWhatsapp
        mensaje={mensajeDeWhatsapp}
        className="flex h-13 flex-2 items-center justify-center gap-2 bg-accent text-ui font-medium text-white hover:bg-accent/90"
      >
        <IconoWhatsapp className="size-5" />
        WhatsApp
      </EnlaceDeWhatsapp>
    </div>
  );
}
