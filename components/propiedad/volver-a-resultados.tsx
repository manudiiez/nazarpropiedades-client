"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

// "Volver a resultados". Si se llegó desde el catálogo, vuelve ATRÁS en el
// historial: así la lista conserva sus filtros, su scroll y lo que se cargó
// con "Cargar más". Si se llegó de afuera (Google, un link de WhatsApp), no hay
// resultados a los que volver: el link lleva al catálogo de esa operación.
export function VolverAResultados({
  href,
  className,
  children,
  "aria-label": ariaLabel,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
}) {
  const router = useRouter();

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={className}
      onClick={(evento) => {
        let anterior: URL | null = null;
        try {
          anterior = document.referrer === "" ? null : new URL(document.referrer);
        } catch {
          anterior = null;
        }
        if (anterior !== null && anterior.origin === location.origin && anterior.pathname === "/propiedades") {
          evento.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </Link>
  );
}
