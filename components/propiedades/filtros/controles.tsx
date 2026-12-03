import { formatearEntero } from "@/lib/format";
import { CAMPO } from "@/components/ui/estilos";
import { deshabilitada, type Opcion } from "./opciones";

// Los controles del filtro. Todos son inputs nativos (checkbox, radio,
// number) dentro del `<form>`: el estado vive en el formulario y en la URL,
// no en React, y todo funciona sin JavaScript.
//
// Las píldoras y los segmentados son un `input.sr-only` + un `<span>` que se
// pinta con `peer-checked:`. El input sigue siendo el que recibe el foco y el
// que lee el lector de pantalla; el `peer-focus-visible:` dibuja el foco en el
// span.

const FOCO = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent";

function conConteo(etiqueta: string, count: number | null): string {
  return count === null ? etiqueta : `${etiqueta} (${formatearEntero(count)})`;
}

export function Grupo({ titulo, children, className = "" }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={`flex min-w-0 flex-col gap-2.5 ${className}`}>
      <legend className="mb-2.5 text-ui font-medium">{titulo}</legend>
      {children}
    </fieldset>
  );
}

// Una opción como píldora (mobile) o recuadro (desktop): el diseño redondea
// en el celular y es recto en la pantalla grande.
export function Pildoras({
  tipo = "checkbox",
  nombre,
  opciones,
  elegidas,
  conteos = true,
}: {
  tipo?: "checkbox" | "radio";
  nombre: string;
  opciones: readonly Opcion[];
  elegidas: readonly string[];
  conteos?: boolean;
}) {
  const marcadas = new Set(elegidas);
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map((opcion) => (
        <label key={opcion.valor} className="cursor-pointer has-disabled:cursor-not-allowed">
          <input
            type={tipo}
            name={nombre}
            value={opcion.valor}
            defaultChecked={marcadas.has(opcion.valor)}
            disabled={deshabilitada(opcion, marcadas)}
            className="peer sr-only"
          />
          <span
            className={`flex h-11 min-w-13 items-center justify-center rounded-full border border-line bg-surface px-3.5 text-ui font-medium peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-disabled:opacity-40 hover:border-ink lg:rounded-none ${FOCO}`}
          >
            {conteos ? conConteo(opcion.etiqueta, opcion.count) : opcion.etiqueta}
          </span>
        </label>
      ))}
    </div>
  );
}

// Lista de casillas con conteo a la derecha: los desplegables de desktop.
export function Casillas({
  nombre,
  opciones,
  elegidas,
}: {
  nombre: string;
  opciones: readonly Opcion[];
  elegidas: readonly string[];
}) {
  const marcadas = new Set(elegidas);
  return (
    <div className="flex flex-col">
      {opciones.map((opcion) => (
        <label
          key={opcion.valor}
          className="flex min-h-10 cursor-pointer items-center gap-2.5 px-2 text-ui hover:bg-canvas has-disabled:cursor-not-allowed has-disabled:opacity-40"
        >
          <input
            type="checkbox"
            name={nombre}
            value={opcion.valor}
            defaultChecked={marcadas.has(opcion.valor)}
            disabled={deshabilitada(opcion, marcadas)}
            className="size-4.5 accent-ink"
          />
          <span className="flex-1">{opcion.etiqueta}</span>
          {opcion.count === null ? null : (
            <span className="text-small text-muted tabular-nums">{formatearEntero(opcion.count)}</span>
          )}
        </label>
      ))}
    </div>
  );
}

// Botones unidos (Venta | Alquiler, USD | ARS). Radios: una sola opción.
// `claro`: fondo piedra, la elegida en blanco (desktop y paneles).
// `oscuro`: fondo blanco con borde, la elegida en negro (barra mobile).
// `autoEnvio` aplica el filtro al elegir (con JavaScript; ver EnvioAutomatico).
export function Segmentado({
  nombre,
  opciones,
  elegida,
  tono = "claro",
  autoEnvio = false,
  ancho = false,
  etiqueta,
}: {
  nombre: string;
  opciones: readonly { valor: string; etiqueta: string }[];
  elegida: string | undefined;
  tono?: "claro" | "oscuro";
  autoEnvio?: boolean;
  // Ocupa todo el ancho, opciones iguales.
  ancho?: boolean;
  etiqueta: string;
}) {
  const caja = tono === "claro" ? "bg-canvas" : "border border-line bg-surface";
  const marcada =
    tono === "claro"
      ? "peer-checked:bg-surface peer-checked:shadow-card"
      : "peer-checked:bg-ink peer-checked:text-white";
  return (
    <fieldset className={`flex gap-0.5 p-0.75 ${caja} ${ancho ? "w-full" : "flex-none"}`}>
      <legend className="sr-only">{etiqueta}</legend>
      {opciones.map((opcion) => (
        <label key={opcion.valor} className={`cursor-pointer ${ancho ? "flex-1" : ""}`}>
          <input
            type="radio"
            name={nombre}
            value={opcion.valor}
            defaultChecked={opcion.valor === elegida}
            data-envio-automatico={autoEnvio ? "" : undefined}
            className="peer sr-only"
          />
          <span className={`flex h-8.5 items-center justify-center px-2.5 text-small font-medium lg:h-9.5 lg:px-4 ${marcada} ${FOCO}`}>
            {opcion.etiqueta}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function Numero({
  nombre,
  etiqueta,
  valor,
  placeholder,
}: {
  nombre: string;
  etiqueta: string;
  valor: number | undefined;
  placeholder?: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-caption text-muted">
      {etiqueta}
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        name={nombre}
        defaultValue={valor ?? ""}
        placeholder={placeholder}
        className={`${CAMPO} h-11 text-ui tabular-nums`}
      />
    </label>
  );
}

// Los valores de la URL que el formulario no edita viajan ocultos: el submit
// arma la URL SOLO con lo que manda el formulario, y sin esto aplicar el
// precio borraría, por ejemplo, la provincia o el orden.
export function CamposOcultos({ campos }: { campos: readonly (readonly [string, string])[] }) {
  return (
    <>
      {campos.map(([nombre, valor]) => (
        <input key={`${nombre}=${valor}`} type="hidden" name={nombre} value={valor} />
      ))}
    </>
  );
}
