import Link from "next/link";
import type { Catalog, SiblingListing } from "@/lib/domain";
import { LINK } from "@/components/ui/estilos";
import { buildLabelIndex, labelFor } from "@/lib/data/http/label-index";
import { formatearPrecioPorMes, urlDePropiedadPorId } from "@/lib/format";

// "También disponible en alquiler": los otros avisos de la MISMA propiedad.
//
// La API los manda en `sibling_listings` con id, condición, estado y precio, y
// nada más: no traen tipo ni ubicación, así que el link va sin slug y la ficha
// redirige al canónico. La etiqueta de la condición tampoco viene —solo el
// valor—, así que se resuelve contra el catálogo, igual que en el resto del
// sitio: el front no tiene su propia lista de nombres de operaciones.
//
// Se muestran solo los activos. Un aviso en `draft` o `archived` existe en el
// CRM pero no tiene ficha pública: el link daría 404.

export function OtrosAvisos({
  siblings,
  catalog,
}: {
  siblings: SiblingListing[];
  catalog: Catalog;
}) {
  const publicados = siblings.filter((sibling) => sibling.status === "active");
  if (publicados.length === 0) return null;

  const labels = buildLabelIndex(catalog);

  return (
    // Debajo del precio, chico: es un dato del precio ("también se alquila
    // a tanto"), no una sección.
    <ul className="flex flex-col gap-1 text-ui text-ink-soft">
      {publicados.map((sibling) => (
        <li key={sibling.id}>
          También en {labelFor(labels.conditions, sibling.condition).toLowerCase()}:{" "}
          <Link href={urlDePropiedadPorId(sibling.id)} className={`${LINK} tabular-nums`}>
            {/* Con "por mes" si es alquiler: sin eso, un alquiler de 450.000
                parece un precio de venta. */}
            {formatearPrecioPorMes(sibling.price, sibling.condition)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
