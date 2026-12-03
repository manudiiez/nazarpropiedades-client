"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { Campo, LARGOS, MensajeDeError } from "@/components/formulario-de-consulta";
import { AREA_DE_TEXTO, BOTON } from "@/components/ui/estilos";
import { enviarConsultaDeContacto } from "@/lib/actions/consultas";
import { CAMPOS, ESTADO_INICIAL } from "@/lib/forms/consulta";
import {
  CAMPO_MOTIVO,
  MAX_TEXTO_DE_CONTACTO,
  MOTIVO_POR_DEFECTO,
  MOTIVOS_DE_CONTACTO,
} from "@/lib/forms/contacto";

// La consulta de /contacto: el motivo ("¿Sobre qué es?") y los datos para
// responder. Como los otros formularios, funciona sin JavaScript (un `<form>`
// con `action`; la confirmación llega por el redirect a `?consulta=enviada`) y
// usa `useActionState` solo para marcar lo que el server rechazó.
//
// Diferencias con el diseño, a propósito:
//   - pide nombre Y apellido: la API exige los dos (como en la ficha y en
//     /propietarios);
//   - el email dice "(opcional)", porque lo es;
//   - el texto libre es opcional: con el motivo ya hay consulta (ver
//     lib/forms/contacto.ts).
//
// Los motivos son radios con apariencia de botón: se elige uno y no hace falta
// JavaScript para elegir.

export function FormularioDeContacto() {
  const [estado, accion, enviando] = useActionState(enviarConsultaDeContacto, ESTADO_INICIAL);
  const formulario = useRef<HTMLFormElement>(null);

  const prefijo = useId();
  const idDe = (campo: string) => `${prefijo}-${campo}`;
  const idDeError = (campo: string) => `${prefijo}-${campo}-error`;

  const error = estado.estado === "error" ? estado : null;
  const errorDe = (campo: string): string | undefined => error?.campos[campo];
  const valorDe = (campo: string): string => error?.valores[campo] ?? "";
  const motivo = error === null ? MOTIVO_POR_DEFECTO.valor : valorDe(CAMPO_MOTIVO);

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
      className="flex flex-col gap-4 lg:gap-5.5"
    >
      {error === null ? null : (
        <div role="alert" className="border border-accent bg-surface p-3 text-small">
          <p className="font-medium">{error.titulo}</p>
          <p className="text-ink-soft">{error.mensaje}</p>
        </div>
      )}

      <fieldset>
        <legend className="mb-2 text-ui font-medium lg:mb-2.5">¿Sobre qué es?</legend>
        {/* Mobile: dos por fila (el tercero ocupa dos renglones). Desde
            tablet, en fila y del ancho de su texto. */}
        <div className="grid grid-cols-2 gap-1.5 md:flex md:flex-wrap md:gap-2">
          {MOTIVOS_DE_CONTACTO.map((opcion) => (
            <label key={opcion.valor} className="flex cursor-pointer">
              <input
                type="radio"
                name={CAMPO_MOTIVO}
                value={opcion.valor}
                defaultChecked={motivo === opcion.valor}
                className="peer sr-only"
              />
              <span className="flex min-h-12 w-full items-center justify-center border border-line bg-surface px-2 py-1.5 text-center text-small leading-tight font-medium transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent md:min-h-11.5 md:px-4.5 md:py-0 md:text-ui">
                {opcion.etiqueta}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Nombre y apellido lado a lado siempre; WhatsApp y email, desde tablet. */}
      <div className="grid grid-cols-2 gap-2.5">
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

        <div className="col-span-2 flex flex-col gap-1">
          <label htmlFor={idDe(CAMPOS.descripcion)} className="sr-only">
            Contanos qué necesitás (opcional)
          </label>
          <textarea
            id={idDe(CAMPOS.descripcion)}
            name={CAMPOS.descripcion}
            defaultValue={valorDe(CAMPOS.descripcion)}
            placeholder="Contanos qué necesitás"
            rows={4}
            maxLength={MAX_TEXTO_DE_CONTACTO}
            aria-invalid={errorDe(CAMPOS.descripcion) === undefined ? undefined : true}
            aria-describedby={
              errorDe(CAMPOS.descripcion) === undefined ? undefined : idDeError(CAMPOS.descripcion)
            }
            className={AREA_DE_TEXTO}
          />
          <MensajeDeError id={idDeError(CAMPOS.descripcion)} error={errorDe(CAMPOS.descripcion)} />
        </div>
      </div>

      {/* Sin input donde mostrarse: si aparece, es un bug nuestro, pero
          callarlo deja un formulario que no se envía sin explicación. */}
      <MensajeDeError id={idDeError(CAMPOS.fuente)} error={errorDe(CAMPOS.fuente)} />

      <button type="submit" disabled={enviando} className={`${BOTON.oscuro} w-full`}>
        {enviando ? "Enviando…" : "Enviar consulta"}
      </button>
      <p className="text-center text-caption text-ink-soft lg:text-left lg:text-small">
        El email lo usamos por si el número tiene un error.
      </p>
    </form>
  );
}
