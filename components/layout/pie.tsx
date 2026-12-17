import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { BOTON } from "@/components/ui/estilos";
import { IconoInstagram, IconoWhatsapp } from "@/components/ui/iconos";
import { getContacto } from "@/lib/config";
import { urlDelListado } from "@/lib/filters";
import { lineaDeCorredor, rotuloDeCorredores, urlDeWhatsapp, whatsappLegible } from "@/lib/contacto";
import { NOMBRE_DEL_SITIO } from "@/lib/seo";

// El footer del sitio. Una columna en mobile (con aire abajo para que el botón
// de WhatsApp no tape el último renglón) y tres desde desktop: marca,
// navegación y contacto (con las redes). Sin columna de oficina: la
// inmobiliaria todavía no tiene una, y la atención (CONTACTO_HORARIOS,
// "Atención 24/7") va con el contacto.
//
// Los datos de contacto salen de variables de entorno (`getContacto()`), nunca
// del código. Son de runtime, así que el footer se renderiza por request
// (`connection()`) y el layout lo pone en un `<Suspense>`: prerenderizado,
// quedaría horneado sin datos, porque el build corre sin variables.
//
// Lo que no está configurado no se dibuja, y una columna que queda vacía
// tampoco: un "[Calle 1234]" o un título sin nada abajo parece un sitio a
// medio hacer.

// Los mismos destinos que el header: links con los filtros en la URL.
const NAVEGACION: readonly { etiqueta: string; href: string }[] = [
  { etiqueta: "Comprar", href: urlDelListado({ condition: ["sale"] }) },
  { etiqueta: "Alquilar", href: urlDelListado({ condition: ["rent"] }) },
  { etiqueta: "Poner en venta o alquiler", href: "/propietarios" },
];

export async function Pie() {
  await connection();
  const { horarios, whatsapp, telefono, email, instagram, facebook, corredores } = getContacto();

  // Fijo y no `new Date().getFullYear()`: aunque el footer es por request, el
  // año cambia una vez por año y no justifica leer el reloj en el render.
  const año = 2026;

  // Instagram va como botón al pie del contacto; acá queda el resto.
  const redes = [{ etiqueta: "Facebook", href: facebook }].filter(
    (red): red is { etiqueta: string; href: string } => red.href !== null,
  );

  // WhatsApp y teléfono son el mismo número: se muestra uno, el de WhatsApp
  // si está configurado.
  const numero = whatsapp !== null ? whatsappLegible(whatsapp) : telefono;

  const hayContacto =
    horarios.length > 0 ||
    numero !== null ||
    email !== null ||
    instagram !== null ||
    redes.length > 0;
  const enlace = "hover:text-accent";

  return (
    <footer className="mt-auto border-t border-line bg-surface px-4 pt-9 pb-24 md:px-10 lg:px-20 lg:pt-14 lg:pb-10">
      <div className="mx-auto flex max-w-content flex-col gap-5.5 lg:gap-10">
        <div className="flex flex-col gap-5.5 text-ui leading-relaxed lg:grid lg:grid-cols-3 lg:gap-10 lg:text-body">
          <div className="flex flex-col gap-3.5">
            <Image
              src="/nazar-logo.png"
              alt={NOMBRE_DEL_SITIO}
              width={900}
              height={277}
              className="h-9.5 w-auto self-start lg:h-10.5"
            />
            {corredores.length === 0 ? null : (
              <p className="hidden text-ink-soft lg:block">
                {rotuloDeCorredores(corredores.length)}:
                {corredores.map((corredor) => (
                  <Fragment key={corredor.nombre}>
                    <br />
                    {lineaDeCorredor(corredor)}
                  </Fragment>
                ))}
              </p>
            )}
          </div>

          <nav aria-labelledby="pie-navegacion" className="flex flex-col">
            <h2 id="pie-navegacion" className="mb-2 hidden font-medium lg:block">
              Propiedades
            </h2>
            {NAVEGACION.map((item) => (
              <Link key={item.href} href={item.href} className={enlace}>
                {item.etiqueta}
              </Link>
            ))}
          </nav>

          {!hayContacto ? null : (
            <div className="flex flex-col">
              <h2 className="mb-2 hidden font-medium lg:block">Contacto</h2>
              {/* La atención ("Atención 24/7"), de CONTACTO_HORARIOS. */}
              {horarios.map((horario) => (
                <span key={horario} className="text-ink-soft">
                  {horario}
                </span>
              ))}
              {/* Un solo número: el de WhatsApp es el mismo que el teléfono. */}
              {numero === null ? null : <span>Número: {numero}</span>}
              {email === null ? null : (
                <a href={`mailto:${email}`} className={enlace}>
                  {email}
                </a>
              )}
              {/* Las redes van en la columna de contacto, en una línea. */}
              {redes.length === 0 ? null : (
                <span className="flex gap-4">
                  {redes.map((red) => (
                    <a key={red.etiqueta} href={red.href} className={enlace}>
                      {red.etiqueta}
                    </a>
                  ))}
                </span>
              )}
              {/* Botones a WhatsApp e Instagram, abajo; cada uno solo si está configurado. */}
              {whatsapp === null && instagram === null ? null : (
                <div className="mt-3.5 flex gap-2.5">
                  {whatsapp === null ? null : (
                    <a href={urlDeWhatsapp(whatsapp)} aria-label="WhatsApp" className={BOTON.icono}>
                      <IconoWhatsapp className="size-5" />
                    </a>
                  )}
                  {instagram === null ? null : (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className={BOTON.icono}
                    >
                      <IconoInstagram />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {corredores.length === 0 ? null : (
          <p className="text-caption text-muted lg:hidden">
            {rotuloDeCorredores(corredores.length)}:
            {corredores.map((corredor) => (
              <Fragment key={corredor.nombre}>
                <br />
                {lineaDeCorredor(corredor)}
              </Fragment>
            ))}
          </p>
        )}

        <p className="hidden border-t border-line pt-5 text-small text-muted lg:block">
          © {año} {NOMBRE_DEL_SITIO} · Mendoza, Argentina
        </p>
      </div>
    </footer>
  );
}
