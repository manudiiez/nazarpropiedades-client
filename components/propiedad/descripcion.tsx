import { useId } from "react";
import { parrafosDeDescripcion } from "@/lib/format";
import { Bloque } from "./seccion";

// La descripción del CRM. En mobile, si es larga, se ven los dos primeros
// párrafos y "Leer más"; desde desktop, entera.
//
// El desplegable es CSS (un checkbox con `peer`), no estado de React: funciona
// sin JavaScript y el texto completo está siempre en el HTML, que es lo que
// lee Google.
const PARRAFOS_A_LA_VISTA = 2;
// Peso normal y no `font-light`: el 300 de Jost en el gris de fondo se lee
// con esfuerzo, y esto es lo que el visitante vino a leer.
const PARRAFO = "text-body leading-relaxed font-normal whitespace-pre-line text-pretty lg:max-w-measure lg:text-body-lg";

const BOTON_DE_TEXTO =
  // Sin `display`: cada etiqueta pone el suyo (ver la regla de `BOTON`).
  "h-10 cursor-pointer items-center self-start text-ui font-medium underline peer-focus-visible:outline-2 peer-focus-visible:outline-ink";

export function Descripcion({ texto }: { texto: string | null }) {
  const id = useId();
  const parrafos = parrafosDeDescripcion(texto);
  // Sin descripción no va el bloque: el título y las cifras ya dicen qué es.
  if (parrafos.length === 0) return null;

  const visibles = parrafos.slice(0, PARRAFOS_A_LA_VISTA);
  const resto = parrafos.slice(PARRAFOS_A_LA_VISTA);

  return (
    <Bloque titulo="Descripción">
      {visibles.map((parrafo, i) => (
        <p key={i} className={PARRAFO}>
          {parrafo}
        </p>
      ))}
      {resto.length === 0 ? null : (
        <>
          <input id={id} type="checkbox" className="peer sr-only" />
          <div className="hidden flex-col gap-3 peer-checked:flex lg:flex lg:gap-3.5">
            {resto.map((parrafo, i) => (
              <p key={i} className={PARRAFO}>
                {parrafo}
              </p>
            ))}
          </div>
          {/* Dos etiquetas del mismo checkbox, una por estado: el texto no
              se puede cambiar desde `peer` adentro de un mismo elemento. */}
          <label htmlFor={id} className={`${BOTON_DE_TEXTO} flex peer-checked:hidden lg:hidden`}>
            Leer más
          </label>
          <label htmlFor={id} className={`${BOTON_DE_TEXTO} hidden peer-checked:flex lg:hidden`}>
            Leer menos
          </label>
        </>
      )}
    </Bloque>
  );
}
