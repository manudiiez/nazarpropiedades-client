import Link from "next/link";
import { Capa } from "@/components/ui/capa";
import { BOTON } from "@/components/ui/estilos";
import { IconoAjustes, IconoBuscar, IconoChevron, IconoCerrar } from "@/components/ui/iconos";
import { aplicarFiltros } from "@/lib/actions/filtros";
import { EN_URL, PARAMS, urlDelListado } from "@/lib/filters";
import { CamposOcultos, Segmentado } from "./controles";
import { MejorasDelFiltro } from "./mejoras-del-filtro";
import {
  filtrosEnElPanel,
  opcionesDeDepartamento,
  opcionesDeOperacion,
  opcionesDeTipo,
  resumenDeDormitorios,
  resumenDePrecio,
  resumenDeSeleccion,
} from "./opciones";
import {
  SeccionDepartamento,
  SeccionDormitorios,
  SeccionOtrasOperaciones,
  SeccionPrecio,
  SeccionTipo,
  SeccionesExtra,
  type DatosDelFiltro,
} from "./secciones";

// La barra de filtros del catálogo. Diseño: "Catalogo 6b" Mobile y Desktop.
//
// Son DOS formularios, uno por tamaño, y se ve uno solo: el mobile pone todo
// en un panel que sube desde abajo, el desktop reparte en desplegables y un
// panel lateral. Un mismo campo repetido en un solo formulario mandaría dos
// valores, y destildar uno no destildaría el otro.
//
// El submit es la Server Action de siempre (`aplicarFiltros`): FormData →
// filtros → URL canónica → redirect. Funciona sin JavaScript. Lo que cada
// formulario no edita (provincia, orden) viaja en campos ocultos para que
// aplicar un filtro no borre otro.
//
// Los paneles van en una `Capa` (popover nativo: abren con el botón y cierran
// con Esc sin JS; con JS, también con un clic afuera, sin que ese clic active
// lo que hay debajo). Los desplegables de desktop son `<details>`.
//
// El buscador de texto filtra por `direccion`: la API busca solo en barrio,
// calle y dirección, así que no promete "código" (el diseño sí) y sugiere
// con un `<datalist>` los departamentos y zonas que hay publicados.

const PANEL_MOBILE = "filtros-panel-mobile";
const PANEL_DESKTOP = "filtros-panel-desktop";

function ocultos({ filtros }: DatosDelFiltro): [string, string][] {
  const campos: [string, string][] = [];
  if (filtros.province !== undefined) campos.push([PARAMS.provincia, filtros.province]);
  if (filtros.sort !== undefined) campos.push([PARAMS.orden, EN_URL.orden(filtros.sort)]);
  return campos;
}

export function BarraDeFiltros({ datos }: { datos: DatosDelFiltro }) {
  return (
    <>
      <FormularioMobile datos={datos} />
      <FormularioDesktop datos={datos} />
    </>
  );
}

function Buscador({ datos, id }: { datos: DatosDelFiltro; id: string }) {
  const sugerencias = opcionesDeDepartamento(datos.facets, datos.catalog)
    .filter((d) => d.count !== 0)
    .flatMap((d) => [d.etiqueta, ...d.zonas.filter((z) => z.count !== 0).map((z) => z.etiqueta)]);

  return (
    <div className="flex h-11 items-center border border-line bg-surface pr-2 focus-within:border-ink">
      {/* La lupa es el botón de enviar, y va PRIMERO: Enter en el campo envía
          con el primer botón de envío del formulario, y los "Aplicar" de los
          desplegables cerrados no siempre cuentan. */}
      <button type="submit" aria-label="Buscar" className="flex size-11 flex-none items-center justify-center text-muted hover:text-ink">
        <IconoBuscar className="size-4.5" />
      </button>
      <label className="sr-only" htmlFor={`${id}-direccion`}>
        Barrio, calle o dirección
      </label>
      <input
        id={`${id}-direccion`}
        type="search"
        name={PARAMS.direccion}
        defaultValue={datos.filtros.addressQuery ?? ""}
        placeholder="Barrio, calle o dirección"
        list={`${id}-sugerencias`}
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-muted lg:text-ui"
      />
      <datalist id={`${id}-sugerencias`}>
        {[...new Set(sugerencias)].map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}

function Operacion({ datos, tono }: { datos: DatosDelFiltro; tono: "claro" | "oscuro" }) {
  const elegida = datos.filtros.condition?.[0];
  return (
    <Segmentado
      etiqueta="Operación"
      nombre={PARAMS.operacion}
      opciones={opcionesDeOperacion(datos.facets, datos.catalog, datos.filtros).principales}
      elegida={elegida === undefined ? undefined : EN_URL.operacion(elegida)}
      tono={tono}
      autoEnvio
    />
  );
}

function Contador({ n }: { n: number }) {
  if (n === 0) return null;
  return <span className="min-w-5 bg-ink px-1.25 text-center text-micro leading-5 font-medium text-white">{n}</span>;
}

// ── Mobile y tablet ─────────────────────────────────────────────────────────

function FormularioMobile({ datos }: { datos: DatosDelFiltro }) {
  const { filtros } = datos;
  const tipos = opcionesDeTipo(datos.facets, datos.catalog);
  const enElPanel = filtrosEnElPanel(filtros, true);

  return (
    <form action={aplicarFiltros} className="flex flex-col gap-2 border-b border-line bg-canvas px-4 pt-2.5 pb-3 md:px-10 lg:hidden">
      <MejorasDelFiltro />
      <CamposOcultos campos={ocultos(datos)} />
      <Buscador datos={datos} id="mobile" />
      <div className="flex gap-2">
        <Operacion datos={datos} tono="oscuro" />
        <button
          type="button"
          popoverTarget={PANEL_MOBILE}
          className="flex h-10.5 min-w-0 flex-1 items-center justify-center gap-1.5 border border-line bg-surface px-2.5 text-small font-medium whitespace-nowrap"
        >
          <span className="truncate">{resumenDeSeleccion(tipos, filtros.propertyType ?? [], "Tipo", "tipos")}</span>
          <IconoChevron className="size-3.5 flex-none text-muted" />
        </button>
        <button
          type="button"
          popoverTarget={PANEL_MOBILE}
          className="flex h-10.5 flex-1 items-center justify-center gap-1.5 border border-ink bg-surface px-2.5 text-small font-medium whitespace-nowrap"
        >
          Más filtros
          <Contador n={enElPanel} />
        </button>
      </div>

      <Capa
        id={PANEL_MOBILE}
        etiqueta="Filtros"
        posicion="abajo"
        // Hoja que sube desde abajo, dejando ver un poco de la página arriba.
        panel="flex h-[calc(100dvh-3.5rem)] w-full flex-col bg-surface"
      >
        <div className="flex items-center justify-between border-b border-line px-4 pt-2 pb-3">
          <button type="button" popoverTarget={PANEL_MOBILE} popoverTargetAction="hide" aria-label="Cerrar" className="flex size-11 items-center">
            <IconoCerrar className="size-5" />
          </button>
          <span className="text-body-lg font-medium">Filtros</span>
          <Link href={urlDelListado({ sort: filtros.sort })} className="flex h-11 items-center text-ui font-medium underline">
            Limpiar
          </Link>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-6.5 overflow-y-auto overscroll-contain px-4 pt-5 pb-6">
          <SeccionOtrasOperaciones datos={datos} />
          <SeccionTipo datos={datos} como="pildoras" />
          <SeccionDepartamento datos={datos} como="pildoras" />
          <SeccionPrecio datos={datos} />
          <SeccionDormitorios datos={datos} />
          <SeccionesExtra datos={datos} />
        </div>
        <div className="border-t border-line px-4 pt-3 pb-5">
          <button type="submit" className={`${BOTON.principal} w-full`}>
            Ver resultados
          </button>
        </div>
      </Capa>
    </form>
  );
}

// ── Desktop ─────────────────────────────────────────────────────────────────

function Desplegable({
  etiqueta,
  valor,
  ancho,
  activo,
  derecha = false,
  children,
}: {
  etiqueta: string;
  valor: string;
  // Hay algo elegido: debajo de `xl` el botón muestra solo la etiqueta, y esto
  // es lo que avisa que filtra (el valor está en las etiquetas de abajo).
  activo: boolean;
  // El ancho del panel, que depende de lo que tiene adentro.
  ancho: string;
  // Abre hacia la izquierda, alineado al borde derecho del botón: el último
  // desplegable de la barra, si no, se sale de la pantalla al abrirse.
  derecha?: boolean;
  children: React.ReactNode;
}) {
  // Lo elegido ("Godoy Cruz", "USD 100.000 a USD 300.000") alargaba el botón
  // y, sin poder achicarse, empujaba "Más filtros" fuera de la pantalla y
  // abría un scroll horizontal. Ahora el valor se ve solo desde `xl` (y se
  // recorta si igual no entra); más angosto, la etiqueta sola y un punto si
  // filtra. El valor completo va en el `title`.
  return (
    <details data-desplegable className="group relative min-w-0">
      {/* El marcador de Safari no tiene utilidad de Tailwind (ver Encabezado). */}
      <summary
        title={`${etiqueta}: ${valor}`}
        className={`flex h-11 cursor-pointer list-none items-center gap-2 border bg-surface px-3.5 text-small group-open:border-ink [&::-webkit-details-marker]:hidden ${activo ? "border-ink" : "border-line"}`}
      >
        <span className={`xl:hidden ${activo ? "font-medium" : ""}`}>{etiqueta}</span>
        {activo ? <span aria-hidden className="size-1.5 flex-none rounded-full bg-accent xl:hidden" /> : null}
        <span className="hidden min-w-0 truncate xl:inline">
          {etiqueta}: <span className="font-medium">{valor}</span>
        </span>
        <IconoChevron className="size-3.5 flex-none text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className={`absolute top-full ${derecha ? "right-0" : "left-0"} z-30 mt-2 flex flex-col gap-3 border border-line bg-surface p-3 shadow-popover ${ancho}`}>
        {children}
        <button type="submit" className={BOTON.principalCompacto}>
          Aplicar
        </button>
      </div>
    </details>
  );
}

function FormularioDesktop({ datos }: { datos: DatosDelFiltro }) {
  const { filtros } = datos;
  const tipos = opcionesDeTipo(datos.facets, datos.catalog);
  const departamentos = opcionesDeDepartamento(datos.facets, datos.catalog);
  const enElPanel = filtrosEnElPanel(filtros, false);

  return (
    <form action={aplicarFiltros} className="hidden border-b border-line bg-surface lg:block">
      <MejorasDelFiltro />
      <CamposOcultos campos={ocultos(datos)} />
      <div className="flex h-16 items-center gap-2.5 px-8 whitespace-nowrap">
        {/* El buscador cede ancho antes que los desplegables (`shrink-4`). */}
        <div className="w-80 min-w-40 shrink-4">
          <Buscador datos={datos} id="desktop" />
        </div>
        <Operacion datos={datos} tono="claro" />
        <Desplegable etiqueta="Tipo" valor={resumenDeSeleccion(tipos, filtros.propertyType ?? [], "Todos", "tipos")}
          activo={(filtros.propertyType?.length ?? 0) > 0}
          ancho="w-64"
        >
          <SeccionTipo datos={datos} como="casillas" />
        </Desplegable>
        <Desplegable
          etiqueta="Departamento"
          valor={resumenDeSeleccion(departamentos, filtros.department ?? [], "Todos", "departamentos")}
          activo={(filtros.department?.length ?? 0) > 0}
          ancho="w-72 max-h-120 overflow-y-auto"
        >
          <SeccionDepartamento datos={datos} como="casillas" />
        </Desplegable>
        <Desplegable etiqueta="Precio" valor={resumenDePrecio(filtros)}
          activo={filtros.priceMin !== undefined || filtros.priceMax !== undefined || filtros.currency !== undefined}
          ancho="w-80"
        >
          <SeccionPrecio datos={datos} titulo={false} />
        </Desplegable>
        <Desplegable etiqueta="Dormitorios" valor={resumenDeDormitorios(filtros)}
          activo={(filtros.bedrooms?.length ?? 0) > 0}
          ancho="w-80"
          derecha
        >
          <SeccionDormitorios datos={datos} titulo={false} />
        </Desplegable>
        <button
          type="button"
          popoverTarget={PANEL_DESKTOP}
          className="flex h-11 flex-none items-center gap-2 border border-ink bg-surface px-3.5 text-small font-medium hover:bg-canvas"
        >
          <IconoAjustes className="size-4" />
          Más filtros
          <Contador n={enElPanel} />
        </button>
      </div>

      <Capa
        id={PANEL_DESKTOP}
        etiquetadaPor={`${PANEL_DESKTOP}-titulo`}
        posicion="derecha"
        panel="flex h-dvh w-full max-w-135 flex-col bg-surface shadow-drawer"
      >
        <div className="flex items-center justify-between border-b border-line px-7 py-5">
          <h2 id={`${PANEL_DESKTOP}-titulo`} className="text-title-sm font-medium">
            Más filtros
          </h2>
          <button
            type="button"
            popoverTarget={PANEL_DESKTOP}
            popoverTargetAction="hide"
            aria-label="Cerrar"
            className="flex size-11 items-center justify-center bg-canvas hover:text-accent"
          >
            <IconoCerrar className="size-4.5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto overscroll-contain px-7 pt-6 pb-8">
          <SeccionOtrasOperaciones datos={datos} />
          <SeccionesExtra datos={datos} />
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line px-7 py-4">
          <Link href={urlDelListado({ sort: filtros.sort })} className="text-ui font-medium underline hover:text-accent">
            Limpiar filtros
          </Link>
          <button type="submit" className={BOTON.principal}>
            Ver propiedades
          </button>
        </div>
      </Capa>
    </form>
  );
}
