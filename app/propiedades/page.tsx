import { Suspense } from "react";
import type { Metadata } from "next";
import { FallaDeDatos } from "@/components/falla-de-datos";
import { GuardarBusqueda } from "@/components/guardados/guardar-busqueda";
import { BotonWhatsapp } from "@/components/layout/boton-whatsapp";
import { Encabezado, type Seccion } from "@/components/layout/encabezado";
import { AvisoDeDescartados } from "@/components/propiedades/aviso-de-descartados";
import { EsqueletoDeResultados } from "@/components/propiedades/esqueleto-de-resultados";
import { BarraDeFiltros } from "@/components/propiedades/filtros/barra-de-filtros";
import { FiltrosAplicados } from "@/components/propiedades/filtros-aplicados";
import { OrdenDelListado } from "@/components/propiedades/orden-del-listado";
import { PaginaFueraDeRango } from "@/components/propiedades/pagina-fuera-de-rango";
import { Resultados } from "@/components/propiedades/resultados";
import { SinResultados } from "@/components/propiedades/sin-resultados";
import { searchListings } from "@/lib/data/queries";
import type { ListingFilters } from "@/lib/domain";
import { PARAMS, filtrosAplicados, searchParamsDesdeFiltros, urlDelListado } from "@/lib/filters";
import { pluralizar } from "@/lib/format";
import { debeIndexar, descripcionDeListado, tituloDeListado } from "@/lib/seo";
import { resolverConsulta, type Consulta } from "./consulta";

// El catálogo. Diseño: Claude Design, "Catalogo 6b" (issue #56).
//
// Streaming, que con `cacheComponents` hay que decidir a mano: la página NO
// hace `await` de nada, así que la cáscara se prerenderiza estática y sale al
// instante. Todo lo que depende de `searchParams` —que es dinámico— va adentro
// de un `<Suspense>`, o el prerender se bloquea y el build falla con
// `blocking-prerender-dynamic`.
//
// Son boundaries separados: el header (sabe qué operación se filtra), los
// filtros (lecturas cacheadas: llegan primero) y los resultados (dependen de
// la búsqueda). `resolverConsulta` se llama una vez y la MISMA promesa va a
// los tres: el parseo y las lecturas del catálogo no se repiten.
//
// TODO(mapa): el diseño muestra la lista al 60% y un mapa con los precios al
// 40%. Espera a que la API exponga las coordenadas en el listado (pedido a la
// sesión de la API); mientras, la grilla ocupa todo el ancho.

// El título refleja los filtros ("Casa en venta en Chacras de Coria"), y las
// combinaciones profundas van con `noindex, follow`: miles de URLs casi
// iguales compiten entre sí. `follow` igual, así las fichas se descubren.
export async function generateMetadata({
  searchParams,
}: PageProps<"/propiedades">): Promise<Metadata> {
  const { filtros, pagina, catalog } = await resolverConsulta(searchParams);
  const titulo = tituloDeListado(filtros, catalog, pagina.page);
  const descripcion = descripcionDeListado(filtros, catalog);
  // La canónica es la URL mínima que produce esta misma lista.
  const url = urlDelListado(filtros, pagina.page);

  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: url },
    robots: debeIndexar({ filtros, pagina: pagina.page })
      ? undefined
      : { index: false, follow: true },
    openGraph: { type: "website", title: titulo, description: descripcion, url },
  };
}

export default function PropiedadesPage({ searchParams }: PageProps<"/propiedades">) {
  const consulta = resolverConsulta(searchParams);

  return (
    <>
      <Suspense fallback={<Encabezado variante="barra" />}>
        <EncabezadoDelListado consulta={consulta} />
      </Suspense>

      {/* Los filtros quedan a mano al bajar por los resultados. */}
      <div className="sticky top-0 z-20">
        <Suspense fallback={<div className="h-28 border-b border-line bg-canvas lg:h-16 lg:bg-surface" />}>
          <SeccionDeFiltros consulta={consulta} />
        </Suspense>
      </div>

      <main className="flex-1 px-4 pt-4 pb-28 md:px-10 lg:px-8 lg:pt-6">
        <Suspense fallback={<EsqueletoDeResultados />}>
          <SeccionDeResultados consulta={consulta} />
        </Suspense>
      </main>

      <BotonWhatsapp />
    </>
  );
}

// "Comprar" o "Alquilar" subrayado según la operación filtrada.
async function EncabezadoDelListado({ consulta }: { consulta: Promise<Consulta> }) {
  const { filtros } = await consulta;
  const [operacion] = filtros.condition ?? [];
  const activo: Seccion | undefined =
    filtros.condition?.length === 1
      ? operacion === "sale"
        ? "comprar"
        : operacion === "rent"
          ? "alquilar"
          : undefined
      : undefined;
  return <Encabezado variante="barra" activo={activo} />;
}

async function SeccionDeFiltros({ consulta }: { consulta: Promise<Consulta> }) {
  const { filtros, facets, catalog } = await consulta;

  return (
    <>
      <BarraDeFiltros datos={{ filtros, facets, catalog }} />
      {/* En desktop los chips van en la franja blanca de los filtros. */}
      <FiltrosAplicados
        filtros={filtros}
        catalog={catalog}
        className="hidden border-b border-line bg-surface px-8 py-2 lg:block"
      />
    </>
  );
}

// "48 propiedades en venta en Godoy Cruz". El título del listado empieza con
// el tipo ("Casa en venta…") o con "Propiedades"; el número va adelante y, si
// hay un tipo, al final (no se pluraliza el tipo: ver tituloDeListado).
function tituloConTotal(titulo: string, total: number): string {
  return titulo.startsWith("Propiedades")
    ? `${pluralizar(total, "propiedad", "propiedades")}${titulo.slice("Propiedades".length)}`
    : `${titulo} · ${pluralizar(total, "resultado")}`;
}

// Lo que se guarda como "búsqueda guardada": los filtros legibles.
function resumenDeFiltros(filtros: ListingFilters, catalog: Consulta["catalog"]): string[] {
  return filtrosAplicados(filtros, catalog).map((a) => a.valor);
}

async function SeccionDeResultados({ consulta }: { consulta: Promise<Consulta> }) {
  const { filtros, pagina, catalog, monedaForzada, descartados } = await consulta;
  const resultado = await searchListings(filtros, pagina);

  // La búsqueda falló (API caída, timeout, payload roto). Los filtros siguen
  // arriba: el visitante puede cambiar la búsqueda sin perder lo que escribió.
  if (!resultado.ok) return <FallaDeDatos failure={resultado.failure} como="section" />;

  const { items, total, page, totalPages } = resultado.data;
  const titulo = tituloDeListado(filtros, catalog);
  const url = urlDelListado(filtros);
  const resumen = resumenDeFiltros(filtros, catalog);
  const query = searchParamsDesdeFiltros(filtros);
  query.delete(PARAMS.pagina);

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <AvisoDeDescartados descartados={descartados} />

      {/* En mobile los chips van acá, con scroll horizontal. */}
      <FiltrosAplicados
        filtros={filtros}
        catalog={catalog}
        className="-mx-4 overflow-x-auto px-4 md:-mx-10 md:px-10 lg:hidden"
        enUnaLinea
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-4">
        <h1 className="text-title-sm font-medium tracking-tight lg:text-title">
          {items.length === 0 && total === 0 ? titulo : tituloConTotal(titulo, total)}
        </h1>
        {items.length === 0 ? null : (
          <div className="flex items-start justify-between gap-2.5 md:justify-end">
            <OrdenDelListado filtros={filtros} monedaForzada={monedaForzada} />
            <GuardarBusqueda id="guardar-busqueda" url={url} titulo={titulo} resumen={resumen} />
          </div>
        )}
      </div>

      {items.length === 0 ? (
        // Vacío por dos razones distintas, y confundirlas miente: si hay
        // resultados pero no en esta página (`?pagina=99`), "no encontramos"
        // es falso.
        total > 0 ? (
          <PaginaFueraDeRango filtros={filtros} totalPages={totalPages} />
        ) : (
          <SinResultados filtros={filtros} catalog={catalog} titulo={titulo} url={url} resumen={resumen} />
        )
      ) : (
        <Resultados
          // La búsqueda nueva reinicia lo que "Cargar más" había sumado.
          key={`${query.toString()}|${page}`}
          iniciales={items}
          query={query.toString()}
          pagina={page}
          tamaño={pagina.limit}
          total={total}
          totalPages={totalPages}
          urlSiguiente={urlDelListado(filtros, page + 1)}
        />
      )}
    </div>
  );
}
