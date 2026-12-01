"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { FONDO_DE_PANEL } from "@/components/ui/estilos";
import { IconoCerrar, IconoMenu } from "@/components/ui/iconos";

// El menú de mobile y tablet: un `popover` nativo que baja desde arriba.
//
// Por qué popover y no un `<details>` (como era): el popover va en la capa
// superior del navegador, ENCIMA de todo — con `<details>` el menú quedaba
// debajo de la barra de filtros fija del catálogo, que tapaba los links. Y
// además cierra solo con un clic afuera o Esc, y su `::backdrop` oscurece y
// desenfoca lo de atrás. Abre y cierra sin JavaScript.
//
// Lo único que necesita JS es cerrarlo al tocar un link: la navegación de
// Next no recarga la página, así que el menú quedaría abierto.

const ID = "menu-movil";

export function MenuMovil({
  enlaces,
  whatsapp,
}: {
  enlaces: readonly { etiqueta: string; href: string; actual: boolean }[];
  // El link de WhatsApp ya resuelto (ver EnlaceDeWhatsapp): es de servidor.
  whatsapp: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const cerrar = () => panel.current?.hidePopover();

  return (
    <>
      <button type="button" popoverTarget={ID} aria-label="Menú" className="flex size-11 items-center justify-center lg:hidden">
        <IconoMenu className="size-5.5" />
      </button>

      <div
        ref={panel}
        id={ID}
        popover="auto"
        aria-label="Menú"
        // Baja desde arriba y ocupa el ancho; el resto de la pantalla queda
        // detrás del fondo oscuro, que al tocarlo cierra el menú.
        className={`fixed inset-x-0 top-0 bottom-auto m-0 h-auto max-h-dvh w-full max-w-none overflow-y-auto border-0 bg-surface p-0 text-ink shadow-popover ${FONDO_DE_PANEL}`}
      >
        <div className="flex h-15 items-center justify-between border-b border-line pr-1 pl-4">
          <Link href="/" onClick={cerrar} aria-label="Nazar Propiedades, ir al inicio">
            <Image src="/nazar-logo.png" alt="" width={900} height={277} className="h-8.5 w-auto" />
          </Link>
          <button type="button" popoverTarget={ID} popoverTargetAction="hide" aria-label="Cerrar menú" className="flex size-11 items-center justify-center">
            <IconoCerrar className="size-5.5" />
          </button>
        </div>
        <nav aria-label="Principal" className="px-4 pb-3">
          <ul className="flex flex-col divide-y divide-line-soft text-lead">
            {enlaces.map((enlace) => (
              <li key={enlace.href}>
                <Link
                  href={enlace.href}
                  onClick={cerrar}
                  aria-current={enlace.actual ? "page" : undefined}
                  className="flex h-13.5 items-center hover:text-accent aria-[current=page]:font-medium"
                >
                  {enlace.etiqueta}
                </Link>
              </li>
            ))}
            <li onClick={cerrar}>{whatsapp}</li>
          </ul>
        </nav>
      </div>
    </>
  );
}
