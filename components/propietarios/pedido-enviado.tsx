import Link from "next/link";
import { IconoCheck } from "@/components/ui/iconos";
import { LINK } from "@/components/ui/estilos";
import { RUTA_PROPIETARIOS } from "@/lib/forms/propietarios";

// La confirmación del pedido: reemplaza al formulario cuando la página vuelve
// del redirect con `?consulta=enviada`. `role="status"` para que el lector de
// pantalla anuncie el cambio.
export function PedidoEnviado() {
  return (
    <section role="status" className="flex flex-col gap-2.5 bg-canvas p-5 md:gap-3.5 md:p-6">
      <h2 className="flex items-center gap-2.5 text-title md:gap-3 md:text-title-lg">
        <IconoCheck className="size-5.5 flex-none md:size-6" />
        Listo, te escribimos hoy
      </h2>
      <p className="text-body text-ink-soft md:text-body-lg">
        Un corredor te va a contactar por WhatsApp para conocer tu propiedad y coordinar la visita.
      </p>
      {/* La confirmación vive en la URL: sin este link, el formulario no
          vuelve hasta editar la dirección a mano. */}
      <Link href={RUTA_PROPIETARIOS} className={`${LINK} self-start py-2.5 text-ui font-medium`}>
        Volver al formulario
      </Link>
    </section>
  );
}
