"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { Campo, LARGOS, MensajeDeError } from "@/components/formulario-de-consulta";
import { BOTON, CAMPO } from "@/components/ui/estilos";
import { Selector } from "@/components/ui/selector";
import { enviarPedidoDePropietario } from "@/lib/actions/consultas";
import { CAMPOS, ESTADO_INICIAL } from "@/lib/forms/consulta";
import { CAMPOS_DEL_PEDIDO, OPERACIONES_DEL_PEDIDO } from "@/lib/forms/propietarios";

// El pedido de contacto de la página de propietarios: qué quiere hacer, el
// tipo de propiedad y los datos para escribirle.
//
// Como el formulario de consulta, funciona sin JavaScript (un `<form>` con
// `action`; la confirmación llega por el redirect a `?consulta=enviada`) y
// usa `useActionState` solo para marcar los campos que el server rechazó.
//
// Diferencias con el diseño, a propósito:
//   - pide nombre Y apellido: la API exige los dos (igual que en la ficha);
//   - el email dice "(opcional)", porque lo es: con el WhatsApp alcanza.
//
// Las operaciones son checkboxes con apariencia de botón: se puede marcar más
// de una ("vender" y "tasar") y no hace falta JavaScript para elegir.

const DEFAULT_OPERACIONES = ["vender"];

export function FormularioDePropietario({ tipos }: { tipos: readonly string[] }) {
  const [estado, accion, enviando] = useActionState(enviarPedidoDePropietario, ESTADO_INICIAL);
  const formulario = useRef<HTMLFormElement>(null);

  const prefijo = useId();
  const idDe = (campo: string) => `${prefijo}-${campo}`;
  const idDeError = (campo: string) => `${prefijo}-${campo}-error`;

  const error = estado.estado === "error" ? estado : null;
  const errorDe = (campo: string): string | undefined => error?.campos[campo];
  const valorDe = (campo: string): string => error?.valores[campo] ?? "";
  const operaciones =
    error === null ? DEFAULT_OPERACIONES : valorDe(CAMPOS_DEL_PEDIDO.operacion).split(",");

  // El foco al primer campo con error (ver FormularioDeConsulta).
  useEffect(() => {
    if (error === null) return;
    const primero = Object.keys(error.campos)[0];
    if (primero === undefined) return;
    const control = formulario.current?.elements.namedItem(primero);
    if (control instanceof HTMLElement) control.focus();
  }, [error]);

  const campo = (
    nombre: string,
    props: Omit<Parameters<typeof Campo>[0], "campo" | "id" | "idDeError" | "error" | "valor">,
  ) => (
    <Campo
      campo={nombre}
      id={idDe(nombre)}
      idDeError={idDeError(nombre)}
      error={errorDe(nombre)}
      valor={valorDe(nombre)}
      {...props}
    />
  );

  return (
    // `key`: al volver con un error se remonta, así los `defaultChecked` y
    // `defaultValue` toman lo que el visitante había mandado.
    <form
      key={error === null ? "inicial" : JSON.stringify(error.valores)}
      ref={formulario}
      action={accion}
      className="flex flex-col gap-3.5 md:gap-4.5"
    >
      {error === null ? null : (
        <div role="alert" className="border border-accent bg-surface p-3 text-small">
          <p className="font-medium">{error.titulo}</p>
          <p className="text-ink-soft">{error.mensaje}</p>
        </div>
      )}

      <fieldset>
        <legend className="mb-2 text-ui font-medium md:mb-2.5 md:text-body">¿Qué querés hacer?</legend>
        <div className="grid grid-cols-3 gap-1.5 md:gap-2">
          {OPERACIONES_DEL_PEDIDO.map((operacion) => (
            <label key={operacion.valor} className="cursor-pointer">
              <input
                type="checkbox"
                name={CAMPOS_DEL_PEDIDO.operacion}
                value={operacion.valor}
                defaultChecked={operaciones.includes(operacion.valor)}
                className="peer sr-only"
              />
              <span className="flex h-13 items-center justify-center border border-line bg-surface text-body font-medium transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent md:h-14 md:text-body-lg">
                {operacion.etiqueta}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Mobile: una columna, con nombre y apellido lado a lado. Desde tablet,
          dos columnas y el tipo a todo el ancho. */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="col-span-2">
          <label htmlFor={idDe(CAMPOS_DEL_PEDIDO.tipo)} className="sr-only">
            Tipo de propiedad
          </label>
          {/* Opcional: no saber cómo se llama lo que uno tiene no debería
              frenar el pedido. Las opciones son el catálogo entero, no las
              publicadas: el propietario puede tener un tipo que hoy no está
              en el sitio. */}
          <Selector
            id={idDe(CAMPOS_DEL_PEDIDO.tipo)}
            name={CAMPOS_DEL_PEDIDO.tipo}
            defaultValue={valorDe(CAMPOS_DEL_PEDIDO.tipo)}
            className={CAMPO}
          >
            <option value="">Tipo de propiedad</option>
            {tipos.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </Selector>
        </div>
        {campo(CAMPOS.nombre, {
          etiqueta: "Tu nombre",
          autoComplete: "given-name",
          maxLength: LARGOS.nombre,
          requerido: true,
        })}
        {campo(CAMPOS.apellido, {
          etiqueta: "Tu apellido",
          autoComplete: "family-name",
          maxLength: LARGOS.apellido,
          requerido: true,
        })}
        {campo(CAMPOS.numero, {
          etiqueta: "Tu WhatsApp",
          tipo: "tel",
          autoComplete: "tel",
          maxLength: LARGOS.numero,
          // Las mismas reglas que valida el server (ver FormularioDeConsulta).
          pattern: "(?:[^0-9]*[0-9]){6,}[^0-9]*",
          ayuda: "Ingresá al menos 6 dígitos. Podés usar espacios o guiones.",
          requerido: true,
          className: "col-span-2 md:col-span-1",
        })}
        {campo(CAMPOS.email, {
          etiqueta: "Tu email (opcional)",
          tipo: "email",
          autoComplete: "email",
          className: "col-span-2 md:col-span-1",
        })}
      </div>

      {/* Errores sin input donde mostrarse: si aparecen, son un bug nuestro,
          pero callarlos deja un formulario que no se envía sin explicación. */}
      <MensajeDeError id={idDeError(CAMPOS.descripcion)} error={errorDe(CAMPOS.descripcion)} />
      <MensajeDeError id={idDeError(CAMPOS.fuente)} error={errorDe(CAMPOS.fuente)} />

      <button type="submit" disabled={enviando} className={`${BOTON.oscuro} w-full`}>
        {enviando ? "Enviando…" : "Quiero que me contacten"}
      </button>
      <p className="text-center text-small text-ink-soft md:text-left">
        Te escribimos por WhatsApp en el día. El email lo usamos por si el número tiene un error.
        <span className="hidden md:inline"> Sin compromiso.</span>
      </p>
    </form>
  );
}
