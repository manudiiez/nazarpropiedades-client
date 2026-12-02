"use client";

import Image from "next/image";
import Link from "next/link";
import { Capa, cerrarCapa } from "@/components/ui/capa";
import { IconoCerrar, IconoMenu } from "@/components/ui/iconos";

// El menú de mobile y tablet: baja desde arriba, dentro de una `Capa`.
//
// Por qué una capa y no un `<details>` (como era): va en la capa superior del
// navegador, ENCIMA de todo — con `<details>` el menú quedaba debajo de la
// barra de filtros fija del catálogo, que tapaba los links. Y un clic afuera
// lo cierra sin activar lo que hay debajo (ver Capa).
//
// Al tocar un link se cierra a mano: la navegación de Next no recarga la
// página, así que el menú quedaría abierto.

const ID = "menu-movil";

export function MenuMovil({
  enlaces,
  whatsapp,
}: {
  enlaces: readonly { etiqueta: string; href: string; actual: boolean }[];
  // El link de WhatsApp ya resuelto (ver EnlaceDeWhatsapp): es de servidor.
  whatsapp: React.ReactNode;
}) {
  const cerrar = () => cerrarCapa(ID);

  return (
    <>
      <button type="button" popoverTarget={ID} aria-label="Menú" className="flex size-11 items-center justify-center lg:hidden">
        <IconoMenu className="size-5.5" />
      </button>

      <Capa
        id={ID}
        etiqueta="Menú"
        posicion="arriba"
        panel="max-h-dvh w-full overflow-y-auto bg-surface shadow-popover"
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
      </Capa>
    </>
  );
}
