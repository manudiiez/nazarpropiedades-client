// El ancho y los márgenes laterales de toda sección: 16px en mobile, 40px en
// tablet, 80px en desktop, y el contenido nunca más ancho que 1280px (el
// diseño a 1440 menos los márgenes). Una sola definición para que el borde
// izquierdo de todas las secciones quede alineado.
export function Contenedor({
  children,
  className = "",
  as: Etiqueta = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "footer" | "nav";
}) {
  return (
    <Etiqueta className="w-full px-4 md:px-10 lg:px-20">
      <div className={`mx-auto w-full max-w-content ${className}`}>{children}</div>
    </Etiqueta>
  );
}

// El título de una sección de página ("Recién ingresadas"): liviano, 30px en
// mobile y 44px desde desktop.
export function TituloDeSeccion({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-heading font-light lg:text-display">
      {children}
    </h2>
  );
}
