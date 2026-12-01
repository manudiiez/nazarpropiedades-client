import { Contenedor } from "@/components/ui/contenedor";
import { CONFIANZA } from "@/lib/contenido/home";

// Cifras de la inmobiliaria y reseñas de clientes.
//
// TODO: datos reales (ver `CONFIANZA` en lib/contenido/home.ts). Mientras
// `confirmado` sea `false`, cada reseña lleva la etiqueta "de ejemplo", igual
// que en el diseño: publicar reseñas inventadas como reales es publicidad
// engañosa, y un número entre corchetes delata que falta el dato.
export function Confianza() {
  const { confirmado, cifras, reseñas } = CONFIANZA;

  return (
    <section aria-labelledby="confianza" className="pt-14 lg:pt-28">
      <h2 id="confianza" className="sr-only">
        Por qué elegirnos
      </h2>
      <Contenedor className="flex flex-col gap-5 lg:gap-6">
        <dl className="grid grid-cols-3 bg-surface">
          {cifras.map((cifra, i) => (
            <div
              key={cifra.leyenda}
              className={`flex flex-col-reverse justify-end gap-1 px-3 py-4.5 lg:gap-1.5 lg:p-9 ${
                i === 0 ? "" : "border-l border-line-soft"
              }`}
            >
              <dt className="text-caption leading-snug text-muted lg:text-body-lg">
                <span className="lg:hidden">{cifra.leyendaCorta}</span>
                <span className="hidden lg:inline">{cifra.leyenda}</span>
              </dt>
              <dd className="text-title-lg tabular-nums lg:text-display lg:font-light">{cifra.valor}</dd>
            </div>
          ))}
        </dl>

        <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
          {reseñas.map((reseña) => (
            <li key={reseña.autor} className="w-72.5 flex-none snap-start md:w-auto">
              <figure className="flex h-full flex-col gap-3 bg-surface p-5 lg:gap-3.5 lg:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-ui tracking-rating lg:text-body" role="img" aria-label="5 de 5 estrellas">
                    ★★★★★
                  </span>
                  {confirmado ? null : (
                    <span className="border border-dashed border-line-strong px-1.5 py-1 font-mono text-micro whitespace-nowrap text-muted">
                      <span className="hidden lg:inline">reseña de </span>ejemplo
                    </span>
                  )}
                </div>
                <blockquote className="text-body lg:text-body-lg">“{reseña.texto}”</blockquote>
                <figcaption className="mt-auto text-small text-muted lg:text-ui">
                  {reseña.autor} · Google
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Contenedor>
    </section>
  );
}
