import Image from "next/image";
import { Suspense } from "react";
import { Encabezado } from "@/components/layout/encabezado";
import { getCatalog } from "@/lib/data/queries";
import { CONSULTA_ENVIADA, PARAM_CONSULTA } from "@/lib/forms/consulta";
import { FOTO_DEL_HERO } from "@/lib/contenido/propietarios";
import { FormularioDePropietario } from "./formulario-de-propietario";
import { PedidoEnviado } from "./pedido-enviado";

// El primer bloque de /propietarios: la promesa y el pedido de contacto
// juntos (decisión del diseño: la elección y los datos de contacto en el
// primer bloque de la página).
//
// Mobile: foto de 300px con el header flotando y el panel blanco montado 64px
// sobre la foto. Desde tablet la foto ocupa todo el bloque y el panel es una
// tarjeta de 640px arriba a la izquierda, como en la home.

type Query = Promise<Record<string, string | string[] | undefined>>;

export function HeroDePropietarios({ searchParams }: { searchParams: Query }) {
  return (
    <section
      aria-labelledby="titulo-propietarios"
      className="relative px-3 pt-59 md:px-6 md:pt-30 md:pb-6 lg:min-h-225 lg:px-10 lg:pt-34 lg:pb-10"
    >
      <div className="absolute inset-x-0 top-0 h-75 bg-stone md:h-auto md:inset-y-0">
        <Image
          src={FOTO_DEL_HERO}
          alt=""
          fill
          priority
          sizes="100vw"
          // TODO: foto propia (ver lib/contenido/propietarios.ts).
          unoptimized
          className="object-cover"
        />
      </div>
      <Encabezado variante="flotante" activo="propietarios" />

      <div className="relative flex flex-col gap-5.5 bg-surface px-5 pt-6.5 pb-6 md:w-160 md:gap-7 md:px-11 md:pt-11 md:pb-10">
        <div className="flex flex-col gap-3 md:gap-4">
          <h1
            id="titulo-propietarios"
            className="text-heading leading-tight font-light md:text-display-lg md:tracking-tight"
          >
            Vendé o alquilá tu propiedad con un trato personal
          </h1>
          <p className="text-body text-ink-soft md:text-lead">
            Un corredor te acompaña de principio a fin. Filtramos a cada comprador e inquilino para
            que trates solo con gente seria y buenos pagadores.
          </p>
        </div>

        {/* La cáscara trae el formulario (sin tipos): es lo que ve casi todo
            el mundo, y sin JavaScript funciona igual. Lo que depende del
            request —la confirmación y las opciones del catálogo— llega en el
            stream. */}
        <Suspense fallback={<FormularioDePropietario tipos={[]} />}>
          <Pedido searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function Pedido({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  if (query[PARAM_CONSULTA] === CONSULTA_ENVIADA) return <PedidoEnviado />;

  // Si el catálogo falla, el tipo queda sin opciones: es opcional y el
  // pedido se puede mandar igual.
  const catalogo = await getCatalog();
  const tipos = catalogo.ok ? (catalogo.data.propertyTypes ?? []).map((tipo) => tipo.label) : [];
  return <FormularioDePropietario tipos={tipos} />;
}
