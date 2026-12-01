import Image from "next/image";
import { INMOBILIARIA, urlDeWhatsapp, whatsappLegible } from "@/lib/contenido/inmobiliaria";

// El footer del sitio. Una columna en mobile (con aire abajo para que el botón
// de WhatsApp no tape el último renglón) y cuatro desde desktop.
//
// Los datos que faltan confirmar (`null` en `INMOBILIARIA`) no se dibujan: un
// "[Calle 1234]" en producción parece un sitio a medio hacer.

export function Pie() {
  const { direccion, horarios, whatsapp, telefono, email, instagram, facebook, corredor } =
    INMOBILIARIA;
  // Fijo y no `new Date().getFullYear()`: el footer va en la cáscara estática,
  // y leer el reloj durante el prerender rompe con
  // `blocking-prerender-current-time`. Se actualiza a mano una vez por año.
  const año = 2026;

  const redes = [
    { etiqueta: "Instagram", href: instagram },
    { etiqueta: "Facebook", href: facebook },
  ].filter((red): red is { etiqueta: string; href: string } => red.href !== null);

  const enlace = "hover:text-accent";

  return (
    <footer className="mt-auto border-t border-line bg-surface px-4 pt-9 pb-24 md:px-10 lg:px-20 lg:pt-14 lg:pb-10">
      <div className="mx-auto flex max-w-content flex-col gap-5.5 lg:gap-10">
        <div className="flex flex-col gap-5.5 text-ui leading-relaxed lg:grid lg:grid-cols-4 lg:gap-10 lg:text-body">
          <div className="flex flex-col gap-3.5">
            <Image src="/nazar-logo.png" alt="Nazar Propiedades" width={900} height={277} className="h-9.5 w-auto self-start lg:h-10.5" />
            {corredor === null ? null : (
              <p className="hidden text-ink-soft lg:block">
                Corredor responsable: {corredor.nombre}
                <br />
                {corredor.matricula}
              </p>
            )}
          </div>

          <div className="flex flex-col text-ink-soft">
            <h2 className="mb-2 hidden font-medium text-ink lg:block">Oficina</h2>
            {direccion === null ? null : <span>{direccion}</span>}
            {/* Mobile: los horarios en una línea; desktop: uno por renglón. */}
            <span className="lg:hidden">{horarios.join(" · ")}</span>
            {horarios.map((horario) => (
              <span key={horario} className="hidden lg:block">
                {horario}
              </span>
            ))}
          </div>

          <div className="flex flex-col">
            <h2 className="mb-2 hidden font-medium lg:block">Contacto</h2>
            {whatsapp === null ? null : (
              <a href={urlDeWhatsapp()} className={enlace}>
                WhatsApp {whatsappLegible(whatsapp)}
              </a>
            )}
            {telefono === null ? null : <span className="hidden text-ink-soft lg:block">Tel. {telefono}</span>}
            {email === null ? null : (
              <a href={`mailto:${email}`} className={enlace}>
                {email}
              </a>
            )}
            {/* En mobile las redes van en la columna de contacto, en una línea. */}
            {redes.length === 0 ? null : (
              <span className="flex gap-4 lg:hidden">
                {redes.map((red) => (
                  <a key={red.etiqueta} href={red.href} className={enlace}>
                    {red.etiqueta}
                  </a>
                ))}
              </span>
            )}
          </div>

          {redes.length === 0 ? null : (
            <div className="hidden flex-col lg:flex">
              <h2 className="mb-2 font-medium">Redes</h2>
              {redes.map((red) => (
                <a key={red.etiqueta} href={red.href} className={enlace}>
                  {red.etiqueta}
                </a>
              ))}
            </div>
          )}
        </div>

        {corredor === null ? null : (
          <p className="text-caption text-muted lg:hidden">
            Corredor responsable: {corredor.nombre} · {corredor.matricula}
          </p>
        )}

        <p className="hidden border-t border-line pt-5 text-small text-muted lg:block">
          © {año} {INMOBILIARIA.nombre} · Mendoza, Argentina
        </p>
      </div>
    </footer>
  );
}
