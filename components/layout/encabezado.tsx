import Image from "next/image";
import Link from "next/link";
import { BotonGuardados } from "@/components/guardados/panel-de-guardados";
import { BOTON } from "@/components/ui/estilos";
import { IconoCerrar, IconoMenu } from "@/components/ui/iconos";
import { urlDelListado } from "@/lib/filters";
import { EnlaceDeWhatsapp } from "./enlace-de-whatsapp";

// El header del sitio.
//
// - `flotante`: barra blanca translúcida separada de los bordes, encima de la
//   foto del hero (home). Posicionada absoluta, así la foto ocupa toda la
//   pantalla por detrás.
// - `normal`: la misma barra, en el flujo de la página.
// - `barra`: blanca, a todo el ancho y con borde abajo (catálogo): ahí el
//   espacio vertical es para los filtros y los resultados.
//
// `activo` subraya la sección en la que se está (Comprar / Alquilar).
//
// El menú mobile es un `<details>`: abre y cierra sin JavaScript, y el
// navegador ya le da el rol y el estado accesibles al `<summary>`. El corazón
// abre los guardados del navegador (favoritos y búsquedas).

export type Seccion = "comprar" | "alquilar" | "propietarios" | "contacto";

const NAVEGACION: readonly { etiqueta: string; href: string; seccion: Seccion }[] = [
  { etiqueta: "Comprar", href: urlDelListado({ condition: ["sale"] }), seccion: "comprar" },
  { etiqueta: "Alquilar", href: urlDelListado({ condition: ["rent"] }), seccion: "alquilar" },
  { etiqueta: "Vendé o alquilá tu propiedad", href: "/propietarios", seccion: "propietarios" },
  { etiqueta: "Contacto", href: "/contacto", seccion: "contacto" },
];

const CAJA = {
  flotante:
    "absolute inset-x-3 top-3 z-20 h-15 bg-white/94 pr-1 pl-3.5 md:inset-x-6 md:top-6 lg:inset-x-10 lg:h-20 lg:px-8",
  normal: "relative z-20 mx-3 mt-3 h-15 bg-white/94 pr-1 pl-3.5 md:mx-6 md:mt-6 lg:mx-10 lg:h-20 lg:px-8",
  barra: "relative z-20 h-15 border-b border-line bg-surface pr-3 pl-4 lg:h-18 lg:px-8",
} as const;

export function Encabezado({
  variante = "normal",
  activo,
}: {
  variante?: keyof typeof CAJA;
  activo?: Seccion;
}) {
  const barra = variante === "barra";

  return (
    <header className={`${CAJA[variante]} flex items-center justify-between`}>
      <div className="flex items-center gap-12 self-stretch">
        <Link href="/" aria-label="Nazar Propiedades, ir al inicio" className="flex items-center">
          <Image
            src="/nazar-logo.png"
            alt=""
            width={900}
            height={277}
            priority
            className={barra ? "h-8.5 w-auto lg:h-11" : "h-7.5 w-auto lg:h-9.5"}
          />
        </Link>

        {/* En la barra la navegación va pegada al logo; en las otras, centrada. */}
        {barra ? <Navegacion activo={activo} barra /> : null}
      </div>

      {barra ? null : <Navegacion activo={activo} />}

      <div className="flex items-center gap-1 lg:gap-3">
        <BotonGuardados />

        {/* Envuelto: el botón trae `inline-flex`, y en el mismo elemento que
            `hidden` gana el que Tailwind emita último. */}
        <div className="hidden lg:block">
          <EnlaceDeWhatsapp className={BOTON.oscuroCompacto}>WhatsApp</EnlaceDeWhatsapp>
        </div>

        <details className="group lg:hidden">
          {/* `list-none` saca el triángulo en Chrome y Firefox; Safari usa su
              propio pseudo-elemento, que no tiene utilidad de Tailwind. */}
          <summary
            className="flex size-11 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden"
            aria-label="Menú"
          >
            <IconoMenu className="size-5.5 group-open:hidden" />
            <IconoCerrar className="hidden size-5.5 group-open:block" />
          </summary>
          <nav
            aria-label="Principal"
            className="absolute inset-x-0 top-full z-30 mt-2 bg-surface px-3.5 py-2 shadow-popover"
          >
            <ul className="flex flex-col divide-y divide-line-soft text-lead">
              {NAVEGACION.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.seccion === activo ? "page" : undefined}
                    className="flex h-13.5 items-center hover:text-accent aria-[current=page]:font-medium"
                  >
                    {item.etiqueta}
                  </Link>
                </li>
              ))}
              <li>
                <EnlaceDeWhatsapp className="flex h-13.5 items-center hover:text-accent">
                  WhatsApp
                </EnlaceDeWhatsapp>
              </li>
            </ul>
          </nav>
        </details>
      </div>
    </header>
  );
}

function Navegacion({ activo, barra = false }: { activo?: Seccion; barra?: boolean }) {
  return (
    <nav aria-label="Principal" className="hidden self-stretch lg:flex">
      <ul
        className={`flex items-stretch whitespace-nowrap ${
          barra ? "gap-8 text-ui font-medium" : "gap-10 text-body tracking-wide"
        }`}
      >
        {NAVEGACION.map((item) => (
          <li key={item.href} className="flex">
            <Link
              href={item.href}
              aria-current={item.seccion === activo ? "page" : undefined}
              // La sección activa lleva una línea abajo, a ras del borde del
              // header (`inset-shadow-tab`), como en el diseño.
              className="flex items-center hover:text-accent aria-[current=page]:inset-shadow-tab"
            >
              {item.etiqueta}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
