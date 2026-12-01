import Image from "next/image";
import Link from "next/link";
import { BOTON } from "@/components/ui/estilos";
import { IconoCerrar, IconoMenu } from "@/components/ui/iconos";
import { urlDeWhatsapp } from "@/lib/contenido/inmobiliaria";
import { urlDelListado } from "@/lib/filters";

// El header del sitio: una barra blanca translúcida separada de los bordes.
//
// - `flotante`: va encima de la foto del hero (home). Posicionado absoluto, así
//   la foto ocupa toda la pantalla por detrás.
// - `normal`: en el flujo de la página, para las rutas sin hero.
//
// El menú mobile es un `<details>`: abre y cierra sin JavaScript, y el
// navegador ya le da el rol y el estado accesibles al `<summary>`.
//
// TODO: favoritos. El diseño tiene un corazón con contador en el header y en
// cada tarjeta, pero no hay dónde guardarlos (ni cuenta ni API). Va en su
// propio issue cuando se decida si viven en el navegador o en la API.

const NAVEGACION = [
  { etiqueta: "Comprar", href: urlDelListado({ condition: ["sale"] }) },
  { etiqueta: "Alquilar", href: urlDelListado({ condition: ["rent"] }) },
  { etiqueta: "Vendé o alquilá tu propiedad", href: "/propietarios" },
  { etiqueta: "Contacto", href: "/contacto" },
] as const;

export function Encabezado({ variante = "normal" }: { variante?: "flotante" | "normal" }) {
  const posicion =
    variante === "flotante"
      ? "absolute inset-x-3 top-3 z-20 md:inset-x-6 md:top-6 lg:inset-x-10"
      : "relative z-20 mx-3 mt-3 md:mx-6 md:mt-6 lg:mx-10";

  return (
    <header
      className={`${posicion} flex h-15 items-center justify-between bg-white/94 pr-1 pl-3.5 lg:h-20 lg:px-8`}
    >
      <Link href="/" aria-label="Nazar Propiedades, ir al inicio">
        <Image
          src="/nazar-logo.png"
          alt=""
          width={900}
          height={277}
          priority
          className="h-7.5 w-auto lg:h-9.5"
        />
      </Link>

      <nav aria-label="Principal" className="hidden lg:block">
        <ul className="flex gap-10 text-body tracking-wide whitespace-nowrap">
          {NAVEGACION.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="hover:text-accent">
                {item.etiqueta}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Envuelto: el botón trae `inline-flex`, y en el mismo elemento que
          `hidden` gana el que Tailwind emita último. */}
      <div className="hidden lg:block">
        <a href={urlDeWhatsapp()} className={BOTON.oscuroCompacto}>
          WhatsApp
        </a>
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
          className="absolute inset-x-0 top-full mt-2 bg-surface px-3.5 py-2 shadow-popover"
        >
          <ul className="flex flex-col divide-y divide-line-soft text-lead">
            {NAVEGACION.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="flex h-13.5 items-center hover:text-accent">
                  {item.etiqueta}
                </Link>
              </li>
            ))}
            <li>
              <a href={urlDeWhatsapp()} className="flex h-13.5 items-center hover:text-accent">
                WhatsApp
              </a>
            </li>
          </ul>
        </nav>
      </details>
    </header>
  );
}
