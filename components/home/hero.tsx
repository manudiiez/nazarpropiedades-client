import { connection } from "next/server";
import { Suspense } from "react";
import { Encabezado } from "@/components/layout/encabezado";
import { BOTON, CAMPO } from "@/components/ui/estilos";
import { IconoBuscar } from "@/components/ui/iconos";
import { Selector } from "@/components/ui/selector";
import { aplicarFiltros } from "@/lib/actions/filtros";
import { FOTOS_DEL_HERO } from "@/lib/contenido/home";
import { getFacets } from "@/lib/data/queries";
import { EN_URL, PARAMS } from "@/lib/filters";
import { CarruselDelHero } from "./carrusel-del-hero";
import { BusquedasFrecuentes } from "./busquedas-frecuentes";

// El hero: foto a pantalla completa, el header flotando arriba y el panel de
// búsqueda abajo. En mobile el panel ocupa el ancho; desde tablet es una
// tarjeta de 680px abajo a la izquierda, con los campos en una fila.
//
// El buscador es solo operación + tipo + texto (decisión del diseño: nada de
// precio ni dormitorios acá; eso está en el listado).
//
// El submit es la misma Server Action que el filtro del listado: buscar desde
// acá y desde el listado llevan a la misma URL canónica, y funciona sin
// JavaScript. Ver `lib/actions/filtros.ts`.

// Comprar/Alquilar son radios con apariencia de botón: elegir uno no necesita
// JavaScript y el valor viaja en el mismo submit. El `value` sale del mismo
// codificador que escribe la URL, así que es exactamente lo que el parseo lee.
const OPERACIONES = [
  { etiqueta: "Comprar", valor: EN_URL.operacion("sale") },
  { etiqueta: "Alquilar", valor: EN_URL.operacion("rent") },
] as const;

export function Hero() {
  return (
    <section
      aria-labelledby="titulo-del-hero"
      // `min-h-svh`: el panel nunca queda cortado por la barra del navegador
      // del celular. El `pt` deja lugar al header y a la leyenda de la foto.
      className="relative flex min-h-svh flex-col justify-end p-3 pt-36 md:p-6 md:pt-44 lg:min-h-215 lg:p-10"
    >
      <CarruselDelHero
        fotos={FOTOS_DEL_HERO}
        leyenda="top-23 left-6.5 items-start md:top-30 md:right-12 md:left-auto md:items-end lg:top-34 lg:right-31"
      />
      <Encabezado variante="flotante" />

      <div className="relative z-10 flex flex-col gap-4 bg-surface px-5 pt-6.5 pb-5.5 md:w-170 md:gap-5 md:px-11 md:pt-11 md:pb-10">
        <h1
          id="titulo-del-hero"
          className="text-heading-lg font-light md:text-display-lg md:tracking-tight"
        >
          Tu próxima propiedad en Mendoza
        </h1>
        <p className="text-body text-ink-soft md:text-lead">
          Inmobiliaria local de Mendoza que conoce cada barrio. Te respondemos por WhatsApp en el día.
        </p>

        <form action={aplicarFiltros} className="flex flex-col gap-4 md:gap-5">
          <fieldset className="grid grid-cols-2 gap-2 md:flex">
            <legend className="sr-only">Operación</legend>
            {OPERACIONES.map((operacion, i) => (
              <label key={operacion.valor} className="cursor-pointer">
                <input
                  type="radio"
                  name={PARAMS.operacion}
                  value={operacion.valor}
                  defaultChecked={i === 0}
                  className="peer sr-only"
                />
                <span className="flex h-11 items-center justify-center border border-ink text-body tracking-wide peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent md:h-10.5 md:px-5 md:tracking-normal">
                  {operacion.etiqueta}
                </span>
              </label>
            ))}
          </fieldset>

          {/* Mobile: campos apilados y el botón aparte. Tablet en adelante: una
              sola fila con borde. Las proporciones (1 : 1,6 : lo que mida el
              botón) son las del diseño y no tienen token: es la única grilla
              con esta forma. */}
          <div className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] md:border md:border-line">
            <Suspense fallback={<SelectorDeTipo opciones={[]} />}>
              <TiposConPublicaciones />
            </Suspense>
            <label className="flex items-center gap-2.5 md:h-15 md:border-l md:border-line md:px-4">
              <IconoBuscar className="hidden size-4.5 shrink-0 md:block" />
              {/* "Barrio o calle" y no "código" ni "buscar": la API busca solo
                  en barrio/calle y dirección, no en el título ni por código. */}
              <span className="sr-only">Barrio, calle o dirección</span>
              <input
                type="search"
                name={PARAMS.direccion}
                placeholder="Barrio, calle o dirección"
                className={`${CAMPO} border-t-0 md:h-full md:border-0 md:px-0`}
              />
            </label>
            <button type="submit" className={`${BOTON.principal} mt-4 md:mt-0 md:h-15 md:tracking-wide`}>
              Buscar
            </button>
          </div>
        </form>

        {/* Desde tablet las búsquedas sugeridas van dentro del panel, como
            links de texto. En mobile van debajo del hero, como chips. */}
        <Suspense fallback={null}>
          <BusquedasFrecuentes variante="links" />
        </Suspense>
      </div>
    </section>
  );
}

// Las opciones del tipo salen de facets: solo los tipos con publicaciones, con
// la etiqueta que manda la API. Mientras carga (o si facets falla) el combo
// ofrece solo "todos", que es una búsqueda válida.
async function TiposConPublicaciones() {
  await connection();
  const facets = await getFacets();
  const opciones = facets.ok
    ? facets.data.propertyTypes.filter((tipo) => tipo.count > 0)
    : [];
  return <SelectorDeTipo opciones={opciones} />;
}

function SelectorDeTipo({ opciones }: { opciones: { value: string; label: string }[] }) {
  return (
    <Selector
      name={PARAMS.tipo}
      aria-label="Tipo de propiedad"
      defaultValue=""
      className={`${CAMPO} md:h-15 md:border-0 md:pl-4`}
    >
      <option value="">Tipo: todos</option>
      {opciones.map((tipo) => (
        <option key={tipo.value} value={tipo.value}>
          {tipo.label}
        </option>
      ))}
    </Selector>
  );
}
