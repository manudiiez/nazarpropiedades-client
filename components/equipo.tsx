import { Contenedor } from "@/components/ui/contenedor";
import { EQUIPO } from "@/lib/contenido/equipo";

// El equipo, chico: quién atiende (en /propietarios y /contacto). Una fila
// desde tablet, apilado en mobile.
// Sin foto todavía: un círculo con las iniciales (ver `EQUIPO`).
export function Equipo() {
  return (
    <section aria-labelledby="equipo" className="pt-12 lg:pt-28">
      <Contenedor className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-20">
        <h2 id="equipo" className="text-heading-sm font-light lg:col-span-5 lg:text-heading">
          Quiénes te atienden
        </h2>
        <ul className="flex flex-col gap-4 md:flex-row md:gap-10 lg:col-span-7">
          {EQUIPO.map((persona) => (
            <li key={persona.nombre} className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-14 flex-none items-center justify-center rounded-full bg-stone text-ui tracking-widest text-ink-soft lg:size-16 lg:text-body"
              >
                {persona.iniciales}
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-title-sm">{persona.nombre}</p>
                <p className="text-small text-ink-soft">{persona.rol}</p>
              </div>
            </li>
          ))}
        </ul>
      </Contenedor>
    </section>
  );
}
