// El bloque con título de la ficha ("Descripción", "Características"…): el
// mismo título y el mismo aire en todas, así ninguna se ve distinta.
export const TITULO_DE_BLOQUE = "text-lead font-medium lg:text-title";

export function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 lg:gap-3.5">
      <h2 className={TITULO_DE_BLOQUE}>{titulo}</h2>
      {children}
    </section>
  );
}
