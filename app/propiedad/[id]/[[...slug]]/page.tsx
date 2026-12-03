import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { FallaDeDatos } from "@/components/falla-de-datos";
import { Encabezado } from "@/components/layout/encabezado";
import { BarraDeContacto, ContactoDeLaFicha } from "@/components/propiedad/contacto";
import { Amenities, Destacados, ListaDeDatos } from "@/components/propiedad/datos";
import { Descripcion } from "@/components/propiedad/descripcion";
import { BarraDeFicha, EncabezadoDeFichaMobile } from "@/components/propiedad/encabezado-de-ficha";
import { Medios } from "@/components/propiedad/medios";
import { OtrosAvisos } from "@/components/propiedad/otros-avisos";
import { TITULO_DE_BLOQUE } from "@/components/propiedad/seccion";
import { Ubicacion, UbicacionCargando } from "@/components/propiedad/ubicacion";
import { TarjetaDePropiedad } from "@/components/propiedades/tarjeta-de-propiedad";
import { IconoUbicacion } from "@/components/ui/iconos";
import { Contenedor } from "@/components/ui/contenedor";
import { getContacto, getSiteUrl } from "@/lib/config";
import { urlDeTelefono } from "@/lib/contacto";
import { getCatalog, getListing, getRelatedListings } from "@/lib/data/queries";
import { isRental, type Catalog, type Listing } from "@/lib/domain";
import { urlDelListado } from "@/lib/filters";
import { CONSULTA_ENVIADA, PARAM_CONSULTA } from "@/lib/forms/consulta";
import {
  descripcionDePropiedad,
  fotosParaCompartir,
  jsonLdAHtml,
  jsonLdDePropiedad,
} from "@/lib/seo";
import {
  destacadosDeLaFicha,
  formatearExpensas,
  formatearPublicacion,
  mensajeDeConsulta,
  partesDelPrecio,
  slugDePropiedad,
  textoDeUbicacion,
  tituloDePropiedad,
  urlDePropiedad,
} from "@/lib/format";

// La ficha de una propiedad. Es la página que más importa: a esta llegan desde
// Google y desde los links que se comparten.
//
// La URL canónica es `/propiedad/{id}/{slug}` y el slug es DECORATIVO: la API
// no tiene slug y lo único que identifica la propiedad es el id. El segmento es
// un catch-all opcional para que `/propiedad/{id}` también resuelva (los otros
// avisos de la misma propiedad llegan sin tipo ni ubicación, así que sus links
// no pueden armar el slug) y redirija al canónico.
//
// Qué pasa con los códigos de estado, que acá importan porque es la URL que
// indexa Google: con `cacheComponents` la respuesta arranca con 200 en cuanto
// sale la cáscara, SIEMPRE. O sea que `notFound()` no devuelve un 404 de HTTP:
// renderiza la pantalla de 404 y Next agrega `<meta name="robots"
// content="noindex">` en el stream, que es lo que mantiene la URL fuera del
// índice. Lo mismo con el redirect del slug, que viaja dentro del stream.
//
// La única forma de un 404 "duro" sería chequear antes de que empiece el
// stream, en Proxy, y ahí no se puede saber si el id existe sin pedirle la
// propiedad a la API en cada request. No vale la pena: lo que protege el SEO es
// el `noindex`, y ya está.
//
// El contenido va en un `<Suspense>` y no bloqueando la página: sin boundary,
// el HTML sale con la cáscara vacía y la ficha entera se renderiza en el
// cliente desde el payload de RSC. Lo verificamos: con boundary el HTML trae la
// ficha completa (59 KB), sin boundary trae 13 KB de cáscara y nada de
// contenido. En la página que tiene que indexar Google eso no es un detalle.
type PropsDeLaRuta = PageProps<"/propiedad/[id]/[[...slug]]">;

// Un id no numérico no es una propiedad que falte: es una URL que no existe, y
// se descarta sin tocar la red.
function idDeParam(crudo: string): number | null {
  if (!/^\d+$/.test(crudo)) return null;
  const id = Number(crudo);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Esta es la página que se comparte por WhatsApp y la que llega desde Google,
// así que la metadata no es decorativa.
//
// Pide la misma propiedad que la página: Next deduplica el pedido y además la
// lectura está cacheada con `use cache`, así que no son dos viajes a la API.
export async function generateMetadata({ params }: PropsDeLaRuta): Promise<Metadata> {
  const { id: crudo } = await params;
  const id = idDeParam(crudo);
  // Sin propiedad no hay nada que describir. El `noindex` es por las dudas: la
  // página va a devolver 404, pero con streaming el status es 200 (ver abajo).
  const sinPropiedad: Metadata = {
    title: "No encontramos esta propiedad",
    robots: { index: false, follow: true },
  };
  if (id === null) return sinPropiedad;

  const resultado = await getListing(id);
  if (!resultado.ok || resultado.data === null) return sinPropiedad;

  const listing = resultado.data;
  const titulo = tituloDePropiedad(listing);
  const descripcion = descripcionDePropiedad(listing);
  // Una sola forma canónica: la URL con el slug derivado. Las otras redirigen,
  // pero la canónica lo deja explícito para los buscadores.
  const url = urlDePropiedad(listing);

  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: titulo,
      description: descripcion,
      url,
      // Sin fotos procesadas se cae a la imagen por defecto del sitio
      // (`app/opengraph-image.tsx`), que hereda del layout.
      images: fotosParaCompartir(listing),
    },
  };
}

export default function PropiedadPage({ params, searchParams }: PropsDeLaRuta) {
  return (
    <Suspense fallback={<FichaCargando />}>
      <Ficha params={params} searchParams={searchParams} />
    </Suspense>
  );
}

// "Coordinar visita" vuelve a esta ficha con `?motivo=visita`: el formulario
// arranca con el mensaje de visita. Sin JavaScript también.
const PARAM_MOTIVO = "motivo";
const MOTIVO_VISITA = "visita";

function primero(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

async function Ficha({
  params,
  searchParams,
}: {
  params: PropsDeLaRuta["params"];
  searchParams: PropsDeLaRuta["searchParams"];
}) {
  const { id: crudo, slug } = await params;

  // Un id no numérico es 404 sin tocar la red: `/propiedad/casa-linda` no es
  // una propiedad que falte, es una URL que no existe.
  const id = idDeParam(crudo);
  if (id === null) notFound();

  const [resultado, catalogo] = await Promise.all([getListing(id), getCatalog()]);

  if (!resultado.ok) {
    return (
      <>
        <Encabezado variante="barra" />
        <main className="flex-1">
          <FallaDeDatos failure={resultado.failure} />
        </main>
      </>
    );
  }

  // `null` es un resultado esperado (la propiedad no existe, o dejó de estar
  // publicada), no una falla: 404, no cartel de error.
  const listing = resultado.data;
  if (listing === null) notFound();

  // Dos URLs para el mismo contenido es contenido duplicado. El slug se
  // recalcula y si no coincide —un link viejo, o alguien editó la zona— se
  // redirige al canónico.
  const slugActual = (slug ?? []).join("/");
  if (slugActual !== slugDePropiedad(listing)) redirect(urlDePropiedad(listing));

  // La hora y los datos de contacto se leen una sola vez, acá, después de
  // declarar que esto se renderiza por request (ver TarjetaDePropiedad y Pie).
  await connection();
  const ahora = new Date();
  const contacto = getContacto();

  // La confirmación de la consulta viene por la URL (`?consulta=enviada`): la
  // action redirige acá después de crearla, que es lo que hace que se vea
  // también sin JavaScript.
  const query = await searchParams;
  const consultaEnviada = primero(query[PARAM_CONSULTA]) === CONSULTA_ENVIADA;
  const visita = primero(query[PARAM_MOTIVO]) === MOTIVO_VISITA;

  const catalog = catalogo.ok ? catalogo.data : {};
  const titulo = tituloDePropiedad(listing);
  const url = urlDePropiedad(listing);
  const siteUrl = getSiteUrl();
  // Los datos estructurados. El `url` va absoluto porque schema.org lo pide
  // así; sin SITE_URL se omite en vez de inventar un dominio.
  const jsonLd = jsonLdDePropiedad(listing, siteUrl === null ? null : `${siteUrl}${url}`);

  // "Volver a resultados" sin historial lleva al catálogo de esta operación.
  const volverA = urlDelListado({ condition: [listing.condition] });
  const urlDeVisita = `${url}?${PARAM_MOTIVO}=${MOTIVO_VISITA}#consulta`;
  const urlDeLlamada = contacto.telefono === null ? null : urlDeTelefono(contacto.telefono);
  const mensaje = mensajeDeConsulta(listing, titulo);

  return (
    <>
      {/* Los datos estructurados, para que Google entienda qué es esta página
          en vez de deducirlo del texto. `jsonLdAHtml` escapa el "<": la
          descripción la escribe el CRM y un "</script>" ahí adentro cerraría
          la etiqueta. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdAHtml(jsonLd) }} />

      <EncabezadoDeFichaMobile id={listing.id} titulo={titulo} volverA={volverA} />
      {/* Envuelto: `Encabezado` trae su propio `display`. */}
      <div className="hidden lg:block">
        <Encabezado variante="barra" activo={seccionDe(listing)} />
      </div>

      <main className="flex-1">
        <Contenedor className="flex flex-col">
          <BarraDeFicha id={listing.id} titulo={titulo} volverA={volverA} migas={migasDe(listing)} />

          <Medios fotos={listing.photos} titulo={titulo} videoUrl={listing.videoUrl} tour360Url={listing.tour360Url} />

          {/* Sin `items-start`: la columna del panel se estira hasta el final de
              la información, y ese es el recorrido del panel `sticky`. Con la
              columna del alto del panel, no tiene por dónde acompañar el scroll. */}
          <div className="flex flex-col gap-8 pt-5 pb-8 lg:flex-row lg:gap-10 lg:pt-9 lg:pb-18 xl:gap-16">
            <div className="flex min-w-0 flex-1 flex-col gap-8 lg:gap-10">
              <Resumen listing={listing} titulo={titulo} ahora={ahora} catalog={catalog} />
              <Destacados destacados={destacadosDeLaFicha(listing.attributes)} />
              <Descripcion texto={listing.description} />
              <ListaDeDatos
                titulo="Características"
                atributos={listing.attributes}
                primeros={[
                  { etiqueta: "Tipo", valor: listing.propertyTypeLabel },
                  { etiqueta: "Operación", valor: listing.conditionLabel },
                ]}
              />
              <Amenities amenities={listing.amenities} />
              <ListaDeDatos titulo="Cerca de la propiedad" atributos={listing.nearbyZones} />
              <Suspense fallback={<UbicacionCargando />}>
                <Ubicacion listing={listing} />
              </Suspense>
            </div>

            <div className="lg:w-90 lg:flex-none xl:w-aside">
              <ContactoDeLaFicha
                listingId={listing.id}
                url={url}
                urlDeVisita={urlDeVisita}
                urlDeLlamada={urlDeLlamada}
                mensajeDeWhatsapp={mensaje}
                mensajeInicial={visita ? mensajeDeConsulta(listing, titulo, "visita") : mensaje}
                consultaEnviada={consultaEnviada}
              />
            </div>
          </div>

          {/* Las relacionadas son una sección accesoria: si la lectura falla,
              degradan a nada (`attemptOr`) y la ficha se muestra igual. Van en
              su propio Suspense para no retrasar la ficha. */}
          <Suspense fallback={null}>
            <Similares id={listing.id} />
          </Suspense>
        </Contenedor>
      </main>

      <BarraDeContacto urlDeVisita={urlDeVisita} urlDeLlamada={urlDeLlamada} mensajeDeWhatsapp={mensaje} />
    </>
  );
}

function seccionDe(listing: Listing): "comprar" | "alquilar" | undefined {
  if (listing.condition === "sale") return "comprar";
  return isRental(listing.condition) ? "alquilar" : undefined;
}

// "Venta · Godoy Cruz · Villa Hipódromo": de lo general a lo particular, sin
// repetir (la zona y el barrio a veces se llaman igual).
function migasDe(listing: Listing): string[] {
  const { location } = listing;
  const partes = [listing.conditionLabel, location.departmentLabel, location.zoneLabel, location.neighborhoodOrStreet]
    .map((parte) => parte?.trim() ?? "")
    .filter((parte) => parte !== "");
  return [...new Set(partes)];
}

// El precio, el título y dónde está. En mobile el precio va primero (es lo
// que se busca al abrir la ficha); desde desktop, debajo del título.
function Resumen({
  listing,
  titulo,
  ahora,
  catalog,
}: {
  listing: Listing;
  titulo: string;
  ahora: Date;
  catalog: Catalog;
}) {
  // "por mes" cuando es alquiler: mostrar un alquiler como precio total es un
  // error de lectura caro.
  const { precio, periodo } = partesDelPrecio(listing.price, listing.condition);
  const expensas = formatearExpensas(listing.expenses);
  const ubicacion = textoDeUbicacion(listing.location);

  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      <h1 className="text-title font-normal text-pretty lg:text-heading-lg lg:leading-heading lg:tracking-tight">{titulo}</h1>

      <div className="flex flex-col gap-2 text-ui text-ink-soft lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-4 lg:gap-y-1">
        {ubicacion === "" ? null : (
          <p className="flex items-center gap-1.5">
            <IconoUbicacion className="size-4 flex-none" />
            {ubicacion}
          </p>
        )}
        <p className="flex flex-none items-baseline gap-3 text-small whitespace-nowrap lg:gap-4 lg:text-ui">
          {/* El número con el que se la nombra por teléfono. */}
          <span className="font-mono text-caption font-medium lg:text-small">Cód. {listing.id}</span>
          <time dateTime={listing.createdAt.toISOString()}>{formatearPublicacion(listing.createdAt, ahora)}</time>
        </p>
      </div>

      <div className="order-first flex flex-col gap-1 lg:order-last lg:gap-2 lg:pt-2">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 lg:gap-x-3">
          <span className="text-heading font-medium tracking-tight tabular-nums lg:text-heading-lg">{precio}</span>
          {periodo === null ? null : <span className="text-ui text-ink-soft lg:text-body">{periodo}</span>}
          {expensas === null ? null : (
            <span className="w-full text-ui text-ink-soft tabular-nums lg:w-auto lg:text-body">{expensas}</span>
          )}
        </p>
        <OtrosAvisos siblings={listing.siblingListings} catalog={catalog} />
      </div>
    </div>
  );
}

async function Similares({ id }: { id: number }) {
  const similares = await getRelatedListings(id);
  if (similares.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 pb-8 lg:gap-5 lg:pb-16">
      <h2 className={TITULO_DE_BLOQUE}>Propiedades similares</h2>
      {/* Mobile: una tira que se desliza; desde tablet, grilla. */}
      <ul className="sin-barra -mx-4 flex snap-x gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4">
        {similares.slice(0, 4).map((listing) => (
          <li key={listing.id} className="w-72 flex-none snap-start md:w-auto">
            <TarjetaDePropiedad listing={listing} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// Mientras llega la propiedad: la forma de la ficha, sin datos.
function FichaCargando() {
  return (
    <>
      <div className="h-14 border-b border-line bg-surface lg:hidden" />
      <div className="hidden lg:block">
        <Encabezado variante="barra" />
      </div>
      <main className="flex-1" aria-busy="true">
        <Contenedor className="flex flex-col gap-5 pb-16 lg:gap-9 lg:pt-15">
          <div className="-mx-4 aspect-4/3 animate-pulse bg-stone md:-mx-10 md:aspect-video lg:mx-0 lg:aspect-auto lg:h-130" />
          <p className="sr-only">Cargando la propiedad…</p>
          <div className="h-9 w-1/2 animate-pulse bg-line-soft" />
          <div className="h-6 w-3/4 animate-pulse bg-line-soft" />
        </Contenedor>
      </main>
    </>
  );
}
