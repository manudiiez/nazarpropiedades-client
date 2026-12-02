"use client";

import { useState } from "react";
import { IconoCompartir } from "@/components/ui/iconos";

// Compartir la ficha. En el celular abre el menú nativo (WhatsApp, etc.); donde
// no existe, copia el link y lo avisa. La URL es la canónica de la página, que
// ya vive en la barra del navegador.
export function BotonCompartir({ titulo, conTexto = false, className }: { titulo: string; conTexto?: boolean; className: string }) {
  const [copiado, setCopiado] = useState(false);

  const compartir = async () => {
    const url = location.href.split("?")[0] ?? location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: titulo, url });
        return;
      } catch (error) {
        // Cerrar el menú sin elegir nada no es un error.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Sin permiso para el portapapeles no hay nada más que hacer.
    }
  };

  return (
    <button type="button" onClick={compartir} aria-label={conTexto ? undefined : "Compartir"} className={className}>
      <IconoCompartir className={conTexto ? "size-4" : "size-5"} />
      {conTexto ? (copiado ? "Link copiado" : "Compartir") : null}
      {/* El aviso, también para el lector de pantalla. */}
      <span role="status" className="sr-only">
        {copiado ? "Link copiado" : ""}
      </span>
    </button>
  );
}
