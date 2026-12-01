import Image from "next/image";
import Link from "next/link";
import { Contenedor } from "@/components/ui/contenedor";
import { BOTON } from "@/components/ui/estilos";
import { FOTO_DE_TASACION } from "@/lib/contenido/home";

// La llamada para propietarios: lleva a /propietarios, donde está el pedido
// de tasación. Foto arriba en mobile, a la derecha desde desktop.
export function Tasacion() {
  return (
    <section aria-labelledby="tasacion" className="py-14 lg:py-28">
      <Contenedor>
        <div className="flex flex-col bg-surface lg:grid lg:grid-cols-2">
          <div className="relative aspect-16/10 bg-stone lg:order-2 lg:aspect-auto lg:min-h-110">
            <Image
              src={FOTO_DE_TASACION}
              alt=""
              fill
              sizes="(min-width: 1069px) 50vw, 100vw"
              // TODO: foto propia (ver lib/contenido/home.ts).
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-3.5 px-5 py-6 lg:gap-4.5 lg:p-16">
            <h2 id="tasacion" className="text-heading-sm leading-heading font-light lg:text-display-sm">
              ¿Querés vender o alquilar tu propiedad?
            </h2>
            <p className="text-body text-ink-soft lg:max-w-prose lg:text-lead">
              Te visitamos, tasamos con valores reales de la zona y la publicamos con fotos
              profesionales. Sin costo hasta concretar la operación.
            </p>
            <Link href="/propietarios" className={`${BOTON.oscuro} lg:mt-2 lg:self-start`}>
              Pedir tasación
            </Link>
          </div>
        </div>
      </Contenedor>
    </section>
  );
}
