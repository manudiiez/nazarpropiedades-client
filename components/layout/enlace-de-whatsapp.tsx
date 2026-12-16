import { Suspense } from "react";
import { connection } from "next/server";
import { getContacto } from "@/lib/config";
import { urlDeWhatsapp } from "@/lib/contacto";

// Un link a WhatsApp con el número de `CONTACTO_WHATSAPP`.
//
// El número es variable de runtime: leerlo en la cáscara prerenderizada lo
// hornearía con el valor del build (ninguno). Por eso va en su propio
// `<Suspense>` con `connection()`, y el fallback es el mismo link apuntando a
// /contacto: la cáscara nunca tiene un link roto, y sin número configurado el
// resultado final es ese mismo.

type Props = {
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
  // El texto con el que se abre la conversación ("Hola, busco…").
  mensaje?: string;
};

export function EnlaceDeWhatsapp(props: Props) {
  return (
    <Suspense fallback={<Enlace href={urlDeWhatsapp(null)} {...props} />}>
      <EnlaceConNumero {...props} />
    </Suspense>
  );
}

async function EnlaceConNumero(props: Props) {
  await connection();
  return <Enlace href={urlDeWhatsapp(getContacto().whatsapp, props.mensaje)} {...props} />;
}

function Enlace({ href, className, children, "aria-label": ariaLabel }: Omit<Props, "mensaje"> & { href: string }) {
  return (
    <a href={href} className={className} aria-label={ariaLabel}>
      {children}
    </a>
  );
}
