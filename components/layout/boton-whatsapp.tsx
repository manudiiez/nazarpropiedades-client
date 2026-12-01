import { IconoWhatsapp } from "@/components/ui/iconos";
import { EnlaceDeWhatsapp } from "./enlace-de-whatsapp";

// El botón redondo de WhatsApp, fijo abajo a la derecha. En el diseño está
// dibujado sobre el hero; fijo es lo que se espera en el celular, que es por
// donde entra la mayoría. El número sale de `CONTACTO_WHATSAPP`.
export function BotonWhatsapp() {
  return (
    <EnlaceDeWhatsapp
      aria-label="Escribinos por WhatsApp"
      className="fixed right-4 bottom-4 z-30 flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-float lg:right-10 lg:bottom-10 lg:size-15"
    >
      <IconoWhatsapp className="size-7 lg:size-7.5" />
    </EnlaceDeWhatsapp>
  );
}
