// Lo que se ve mientras llega la búsqueda: la forma de las tarjetas, sin
// datos. Diseño: "Catalogo 6b", modo loading.
export function EsqueletoDeResultados() {
  return (
    <div aria-busy="true" aria-label="Buscando propiedades" className="flex flex-col gap-5">
      <div className="h-7 w-72 max-w-full animate-pulse bg-line-soft" />
      <ul className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <li key={n} className="border border-line bg-surface">
            <div className="aspect-4/3 animate-pulse bg-line-soft" />
            <div className="flex flex-col gap-2.5 p-4">
              <div className="h-5.5 w-2/5 bg-line-soft" />
              <div className="h-3.5 w-4/5 bg-line-soft" />
              <div className="h-3.5 w-1/2 bg-line-soft" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
