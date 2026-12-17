import Image from "next/image";
import Link from "next/link";
import { BotonGuardarPropiedad } from "@/components/guardados/boton-favorito";
import { IconoAnterior, IconoDescargar } from "@/components/ui/iconos";
import { urlDelPdfDePropiedad } from "@/lib/format";
import { BotonCompartir } from "./boton-compartir";
import { VolverAResultados } from "./volver-a-resultados";

// Lo de arriba de la ficha.
//
// - Mobile: un header propio (volver, logo, compartir, guardar), como en el
//   diseño. El menú del sitio no está: en la ficha, lo que se hace es volver a
//   la lista o consultar (la barra de abajo).
// - Desktop: el header del sitio (lo pone la página) y, debajo, esta barra con
//   "Volver a resultados", la ubicación y PDF / compartir / guardar.
//
// El PDF de la ficha (issue #88) va junto a compartir y guardar, que es donde
// se busca "llevarse" la propiedad. Es un link con `download`: anda sin
// JavaScript.

type Props = { id: number; titulo: string; volverA: string };

const ICONO = "flex size-11 items-center justify-center text-ink hover:text-accent";

export function EncabezadoDeFichaMobile({ id, titulo, volverA }: Props) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-line bg-surface px-1.5 lg:hidden">
      <VolverAResultados href={volverA} aria-label="Volver a resultados" className={ICONO}>
        <IconoAnterior />
      </VolverAResultados>
      <Link href="/" aria-label="Nazar Propiedades, ir al inicio" className="flex items-center">
        <Image src="/nazar-logo.png" alt="" width={900} height={277} priority className="h-7.5 w-auto" />
      </Link>
      <div className="flex">
        <a href={urlDelPdfDePropiedad(id)} download aria-label="Descargar la ficha en PDF" className={ICONO}>
          <IconoDescargar className="size-5" />
        </a>
        <BotonCompartir titulo={titulo} className={ICONO} />
        <BotonGuardarPropiedad id={id} titulo={titulo} className={ICONO} />
      </div>
    </header>
  );
}

const CON_TEXTO =
  "flex h-10 items-center gap-2 border border-line bg-surface px-3.5 text-small font-medium text-ink hover:border-ink";

export function BarraDeFicha({ id, titulo, volverA, migas }: Props & { migas: string[] }) {
  return (
    <div className="hidden h-15 items-center justify-between gap-4 lg:flex">
      <div className="flex min-w-0 items-center gap-5 text-small">
        <VolverAResultados href={volverA} className="flex flex-none items-center gap-1.5 font-medium hover:text-accent">
          <IconoAnterior className="size-4" />
          Volver a resultados
        </VolverAResultados>
        {migas.length === 0 ? null : <p className="truncate text-ink-soft">{migas.join(" · ")}</p>}
      </div>
      <div className="flex flex-none gap-2">
        <a href={urlDelPdfDePropiedad(id)} download className={CON_TEXTO}>
          <IconoDescargar />
          Descargar PDF
        </a>
        <BotonCompartir titulo={titulo} conTexto className={CON_TEXTO} />
        <BotonGuardarPropiedad id={id} titulo={titulo} conTexto className={CON_TEXTO} />
      </div>
    </div>
  );
}
