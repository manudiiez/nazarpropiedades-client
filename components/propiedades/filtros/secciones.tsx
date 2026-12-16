import type { Catalog, Currency, Facets, ListingFilters } from "@/lib/domain";
import {
  EN_URL,
  OPCIONES_AMBIENTES,
  OPCIONES_ANTIGUEDAD,
  OPCIONES_BARRIO_CERRADO,
  OPCIONES_COCHERAS,
  PARAMS,
} from "@/lib/filters";
import { etiquetaDeSeccion } from "@/lib/format";
import { Casillas, Grupo, Numero, Pildoras, Segmentado } from "./controles";
import {
  monedasDisponibles,
  opcionesDeDepartamento,
  opcionesDeOperacion,
  opcionesDeTipo,
  rangoPublicado,
  type Opcion,
} from "./opciones";

// Cada bloque del filtro, listo para ir en el panel mobile, en un desplegable
// o en el panel "Más filtros" de desktop. Todos escriben en el mismo `<form>`
// que los contiene, con los nombres de `PARAMS` (los params de la URL).

export interface DatosDelFiltro {
  filtros: ListingFilters;
  facets: Facets | null;
  catalog: Catalog;
}

// Las opciones fijas del front (dormitorios, cocheras, antigüedad) no tienen
// conteo: facets no lo trae.
const sinConteo = <T,>(opciones: readonly { valor: string; etiqueta: string; dominio: T }[]): Opcion[] =>
  opciones.map(({ valor, etiqueta }) => ({ valor, etiqueta, count: null }));

// Las operaciones que no entran en la barra (alquiler temporario, permuta…).
// Mismo `name` que el segmentado de la barra: es un solo grupo de radios.
export function SeccionOtrasOperaciones({ datos }: { datos: DatosDelFiltro }) {
  const { otras } = opcionesDeOperacion(datos.facets, datos.catalog, datos.filtros);
  if (otras.length === 0) return null;
  return (
    <Grupo titulo="Otras operaciones">
      <Pildoras tipo="radio" nombre={PARAMS.operacion} opciones={otras} elegidas={(datos.filtros.condition ?? []).map(EN_URL.operacion)} />
    </Grupo>
  );
}

export function SeccionTipo({ datos, como }: { datos: DatosDelFiltro; como: "pildoras" | "casillas" }) {
  const opciones = opcionesDeTipo(datos.facets, datos.catalog);
  const elegidas = datos.filtros.propertyType ?? [];
  return como === "casillas" ? (
    <Casillas nombre={PARAMS.tipo} opciones={opciones} elegidas={elegidas} />
  ) : (
    <Grupo titulo="Tipo">
      <Pildoras nombre={PARAMS.tipo} opciones={opciones} elegidas={elegidas} />
    </Grupo>
  );
}

export function SeccionDepartamento({ datos, como }: { datos: DatosDelFiltro; como: "pildoras" | "casillas" }) {
  const departamentos = opcionesDeDepartamento(datos.facets, datos.catalog);
  const elegidos = datos.filtros.department ?? [];
  // Las zonas, solo de los departamentos elegidos (ver opcionesDeDepartamento).
  const zonas = departamentos
    .filter((d) => elegidos.includes(d.valor))
    .flatMap((d) => d.zonas.map((z) => ({ ...z, etiqueta: elegidos.length > 1 ? `${z.etiqueta} · ${d.etiqueta}` : z.etiqueta })));
  const zonasElegidas = datos.filtros.zone ?? [];

  const Lista = como === "casillas" ? Casillas : Pildoras;
  return (
    <div className="flex flex-col gap-5">
      {como === "casillas" ? (
        <Casillas nombre={PARAMS.departamento} opciones={departamentos} elegidas={elegidos} />
      ) : (
        <Grupo titulo="Departamento">
          <Pildoras nombre={PARAMS.departamento} opciones={departamentos} elegidas={elegidos} />
        </Grupo>
      )}
      {zonas.length === 0 ? null : (
        <Grupo titulo="Zona" className={como === "casillas" ? "border-t border-line-soft pt-3" : ""}>
          <Lista nombre={PARAMS.zona} opciones={zonas} elegidas={zonasElegidas} />
        </Grupo>
      )}
    </div>
  );
}

export function SeccionPrecio({ datos, titulo = true }: { datos: DatosDelFiltro; titulo?: boolean }) {
  const { filtros, facets } = datos;
  const monedas = monedasDisponibles(facets);
  // La moneda elegida, o la primera con publicaciones: el rango que se muestra
  // como ayuda tiene que ser el de alguna moneda.
  const moneda: Currency = filtros.currency ?? monedas[0] ?? "USD";
  const rango = rangoPublicado(facets, moneda);

  const contenido = (
    <div className="flex flex-col gap-3">
      <Segmentado
        etiqueta="Moneda"
        nombre={PARAMS.moneda}
        elegida={filtros.currency === undefined ? undefined : EN_URL.moneda(filtros.currency)}
        opciones={monedas.map((m) => ({ valor: EN_URL.moneda(m), etiqueta: m === "ARS" ? "ARS $" : m }))}
        ancho
      />
      <div className="grid grid-cols-2 gap-2.5">
        <Numero nombre={PARAMS.precioMin} etiqueta="Mínimo" valor={filtros.priceMin} placeholder="Sin mínimo" />
        <Numero nombre={PARAMS.precioMax} etiqueta="Máximo" valor={filtros.priceMax} placeholder="Sin máximo" />
      </div>
      {/* El rango publicado como ayuda: un mínimo más alto que lo más caro da
          una lista vacía sin explicación. */}
      {rango === null ? null : <p className="text-caption text-muted">Publicadas: {rango}</p>}
    </div>
  );

  return titulo ? <Grupo titulo="Precio">{contenido}</Grupo> : contenido;
}

export function SeccionDormitorios({ datos, titulo = true }: { datos: DatosDelFiltro; titulo?: boolean }) {
  const pildoras = (
    <Pildoras
      nombre={PARAMS.dormitorios}
      opciones={sinConteo(OPCIONES_AMBIENTES)}
      elegidas={(datos.filtros.bedrooms ?? []).map(EN_URL.ambientes)}
    />
  );
  return titulo ? <Grupo titulo="Dormitorios">{pildoras}</Grupo> : pildoras;
}

// Apto crédito, mascotas, servicios… Salen de facets (con conteo; vienen
// todas aunque tengan 0) y, si facets falla, del catálogo. Sin lista propia.
export function SeccionCaracteristicas({ datos }: { datos: DatosDelFiltro }) {
  const { facets, catalog, filtros } = datos;
  const entradas = facets !== null && facets.features.length > 0 ? facets.features : catalog.features;
  if (entradas === undefined || entradas.length === 0) return null;
  const opciones = entradas.map((e) => ({
    valor: e.value,
    etiqueta: e.label,
    count: "count" in e ? (e.count as number) : null,
  }));
  return (
    <Grupo titulo="Características">
      <Pildoras nombre={PARAMS.caracteristicas} opciones={opciones} elegidas={filtros.features ?? []} />
    </Grupo>
  );
}

// Lo que en desktop va en "Más filtros". En mobile, todo va al panel.
export function SeccionesExtra({ datos }: { datos: DatosDelFiltro }) {
  const { filtros, catalog } = datos;
  const amenities = catalog.amenities ?? [];
  // Las amenities no vienen en facets: salen del catálogo, agrupadas por su
  // sección (son 44; en una sola lista no se encuentra nada).
  const secciones = [...new Set(amenities.map((a) => a.section))];

  return (
    <>
      <Grupo titulo="Baños">
        <Pildoras nombre={PARAMS.banos} opciones={sinConteo(OPCIONES_AMBIENTES)} elegidas={(filtros.bathrooms ?? []).map(EN_URL.ambientes)} />
      </Grupo>
      <Grupo titulo="Cochera">
        <Pildoras nombre={PARAMS.cocheras} opciones={sinConteo(OPCIONES_COCHERAS)} elegidas={(filtros.garageCapacity ?? []).map(EN_URL.cocheras)} />
      </Grupo>
      <Grupo titulo="Antigüedad">
        <Pildoras nombre={PARAMS.antiguedad} opciones={sinConteo(OPCIONES_ANTIGUEDAD)} elegidas={(filtros.age ?? []).map(EN_URL.antiguedad)} />
      </Grupo>
      <Grupo titulo="Barrio cerrado">
        {/* Tres estados: "indiferente" no es lo mismo que "no". */}
        <Pildoras
          tipo="radio"
          nombre={PARAMS.barrioCerrado}
          opciones={[
            { valor: "", etiqueta: "Indiferente", count: null },
            ...OPCIONES_BARRIO_CERRADO.map(({ valor, dominio }) => ({
              valor,
              etiqueta: dominio ? "Sí, cerrado o semiprivado" : "No",
              count: null,
            })),
          ]}
          elegidas={[filtros.gatedCommunity === undefined ? "" : filtros.gatedCommunity ? "si" : "no"]}
        />
      </Grupo>
      <div className="grid gap-6.5 md:grid-cols-2 md:gap-5">
        <Grupo titulo="Superficie cubierta (m²)">
          <div className="grid grid-cols-2 gap-2">
            <Numero nombre={PARAMS.cubiertaMin} etiqueta="Mínima" valor={filtros.coveredAreaMin} placeholder="Mín. m²" />
            <Numero nombre={PARAMS.cubiertaMax} etiqueta="Máxima" valor={filtros.coveredAreaMax} placeholder="Máx. m²" />
          </div>
        </Grupo>
        <Grupo titulo="Superficie total (m²)">
          <div className="grid grid-cols-2 gap-2">
            <Numero nombre={PARAMS.superficieMin} etiqueta="Mínima" valor={filtros.totalAreaMin} placeholder="Mín. m²" />
            <Numero nombre={PARAMS.superficieMax} etiqueta="Máxima" valor={filtros.totalAreaMax} placeholder="Máx. m²" />
          </div>
        </Grupo>
      </div>
      <Grupo titulo="Expensas máximas">
        {/* Una propiedad sin expensas siempre entra: el filtro es "hasta",
            no "tiene". La moneda por defecto es la de la API: pesos. */}
        <div className="flex flex-col gap-2.5 md:flex-row md:items-end">
          <Segmentado
            etiqueta="Moneda de las expensas"
            nombre={PARAMS.expensasMoneda}
            elegida={EN_URL.moneda(filtros.expensesCurrency ?? "ARS")}
            opciones={[
              { valor: EN_URL.moneda("ARS"), etiqueta: "ARS $" },
              { valor: EN_URL.moneda("USD"), etiqueta: "USD" },
            ]}
          />
          <Numero nombre={PARAMS.expensasMax} etiqueta="Hasta" valor={filtros.expensesMax} placeholder="Sin límite" />
        </div>
      </Grupo>
      <SeccionCaracteristicas datos={datos} />
      {secciones.map((seccion) => (
        <Grupo key={seccion ?? "otras"} titulo={etiquetaDeSeccion(seccion)}>
          <Pildoras
            nombre={PARAMS.amenities}
            opciones={amenities
              .filter((a) => a.section === seccion)
              .map((a) => ({ valor: a.value, etiqueta: a.label, count: null }))}
            elegidas={filtros.amenities ?? []}
          />
        </Grupo>
      ))}
    </>
  );
}
