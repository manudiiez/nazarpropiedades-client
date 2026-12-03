import Image from "next/image";
import Link from "next/link";
import { BotonFavorito } from "@/components/guardados/boton-favorito";
import type { ListingSummary } from "@/lib/domain";
import {
  partesDelPrecio,
  resumenDeKeyAttributes,
  textoDeUbicacion,
  tituloDePropiedad,
  urlDePropiedad,
} from "@/lib/format";

// Una propiedad en una grilla o carrusel: la home, el listado y las
// relacionadas de la ficha usan esta misma tarjeta. Server Component: no tiene
// estado y todo el formateo ya está resuelto en lib/format.
//
// Diseño: Claude Design, "Home 6b" (tarjeta de "Recién ingresadas"). Lo que el
// diseño muestra y la API todavía no trae queda afuera, en vez de inventarlo:
// - el corazón de favoritos (ver el TODO en `Encabezado`);
// - las etiquetas "Reservada" / "Bajó de precio": no hay estado ni precio
//   anterior en el contrato del listado.
//
// La tarjeta entera es un solo link: un único destino, un solo foco de teclado.
// El corazón de favoritos va aparte, encima de la foto: un botón dentro de un
// `<a>` no es HTML válido y el clic navegaría además de guardar.
//
// `sizes` sigue a la grilla: 4 columnas en desktop, 2 en tablet y ~288px en el
// carrusel mobile. Se usa la foto grande y NO `thumbnailUrl`: la miniatura mide
// 400x300 y 400 no es un ancho permitido por Next (400 Bad Request).
// El renglón de datos es una línea: con más de tres ("420 m² cubiertos",
// "2 cocheras"…) se parte en una columna de 270px. El resto está en la ficha.
const DATOS_EN_LA_TARJETA = 3;

const SIZES = "(min-width: 1069px) 25vw, (min-width: 735px) 50vw, 288px";

export function TarjetaDePropiedad({ listing }: { listing: ListingSummary }) {
  const { location } = listing;
  // El mismo título y la misma URL canónica que usa la ficha: dos versiones
  // del título de la misma propiedad se desincronizan solas.
  const titulo = tituloDePropiedad(listing);
  const { precio, periodo } = partesDelPrecio(listing.price, listing.condition);
  const datos = resumenDeKeyAttributes(listing.keyAttributes);
  // Una propiedad sin zona cargada no tiene ubicación del catálogo: queda la
  // dirección que cargó el CRM.
  const ubicacion = textoDeUbicacion(location) || location.fullAddress;

  return (
    <article className="relative h-full bg-surface">
      <Link href={urlDePropiedad(listing)} className="group flex h-full flex-col">
        <div className="relative aspect-4/3 overflow-hidden bg-stone">
          {listing.coverPhoto === null ? (
            // El worker de imágenes corre después de la carga: una propiedad
            // recién publicada puede no tener foto todavía. Queda el fondo.
            <span className="absolute inset-0 flex items-center justify-center text-small text-ink-soft">
              Fotos en preparación
            </span>
          ) : (
            <Image
              src={listing.coverPhoto.url}
              alt={`${titulo}${ubicacion === "" ? "" : ` en ${ubicacion}`}`}
              fill
              sizes={SIZES}
              className="object-cover transition-transform duration-500 group-hover:scale-103"
            />
          )}
          {/* Cuenta solo las fotos que se pueden mostrar: la galería abre con
              las mismas que promete la tarjeta. */}
          {listing.photoCount === null || listing.photoCount < 2 ? null : (
            <span className="absolute right-2.5 bottom-2.5 bg-ink/72 px-2 py-1 text-caption text-white tabular-nums">
              {listing.photoCount} fotos
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-1.25 px-4.5 pt-4.5 pb-5 lg:gap-1.5 lg:px-5.5 lg:pt-5.5 lg:pb-6">
          <p className="flex items-baseline gap-1.5">
            <span className="text-title font-medium tabular-nums lg:text-title-lg">{precio}</span>
            {periodo === null ? null : <span className="text-ui text-muted">{periodo}</span>}
          </p>
          <h3 className="text-body leading-snug group-hover:text-accent lg:text-body-lg">{titulo}</h3>
          {ubicacion === "" ? null : <p className="text-ui text-muted">{ubicacion}</p>}
          {datos.length === 0 ? null : (
            // `mt-auto` en un envoltorio: alinea el renglón de datos abajo en
            // una grilla de tarjetas de distinto alto, sin perder el aire.
            <div className="mt-auto pt-2 lg:pt-2.5">
              <p className="border-t border-line-soft pt-2.5 text-small lg:pt-3">
                {datos.slice(0, DATOS_EN_LA_TARJETA).join(" · ")}
              </p>
            </div>
          )}
        </div>
      </Link>
      <BotonFavorito id={listing.id} titulo={titulo} className="absolute top-1.5 right-1.5 lg:top-2 lg:right-2" />
    </article>
  );
}
