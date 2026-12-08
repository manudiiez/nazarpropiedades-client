import { IconoChevron } from "@/components/ui/iconos";

// Un `<select>` con la apariencia del sistema: sin la flecha del navegador,
// con el chevron de los desplegables (que gira al abrir) y, donde el navegador
// lo soporta, la lista también con el diseño. Es el `<select>` de siempre: el
// valor viaja en el submit, anda sin JavaScript y con el teclado. Los estilos
// de la lista están en la utilidad `selector` de `globals.css`.
//
// `className` va al `<select>` (tamaño, borde, padding); `contenedor`, a la
// caja que lo envuelve, para ubicarlo en una grilla. El `pr-10` le deja lugar
// al chevron: `pr` se emite después de `px`, así que gana sobre el de `CAMPO`.
export function Selector({
  className,
  contenedor = "",
  children,
  ...props
}: React.ComponentProps<"select"> & { contenedor?: string }) {
  return (
    <div className={`relative flex ${contenedor}`}>
      <select {...props} className={`peer selector ${className ?? ""} pr-10`}>
        {children}
      </select>
      <IconoChevron className="pointer-events-none absolute top-1/2 right-3.5 size-3.5 -translate-y-1/2 text-muted transition-transform peer-open:rotate-180" />
    </div>
  );
}
