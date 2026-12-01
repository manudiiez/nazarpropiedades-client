import Link from "next/link";
import { BOTON, FONDO_DE_PANEL } from "@/components/ui/estilos";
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
// Los paneles son `popover` nativos (abren con el botón, cierran con Esc o
// clic afuera, sin JS) y los desplegables de desktop son `<details>`.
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

      <div
        id={PANEL_MOBILE}
        popover="auto"
        aria-label="Filtros"
        // Hoja que sube desde abajo, dejando ver un poco de la página arriba.
        className={`fixed inset-x-0 top-14 bottom-0 m-0 h-auto max-h-none w-full max-w-none flex-col border-0 bg-surface p-0 text-ink open:flex ${FONDO_DE_PANEL}`}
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
        <div className="flex flex-1 flex-col gap-6.5 overflow-y-auto px-4 pt-5 pb-6">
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
      </div>
    </form>
  );
}

// ── Desktop ─────────────────────────────────────────────────────────────────

function Desplegable({
  etiqueta,
  valor,
  ancho,
  children,
}: {
  etiqueta: string;
  valor: string;
  // El ancho del panel, que depende de lo que tiene adentro.
  ancho: string;
  children: React.ReactNode;
}) {
  return (
    <details data-desplegable className="group relative">
      {/* El marcador de Safari no tiene utilidad de Tailwind (ver Encabezado). */}
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 border border-line bg-surface px-3.5 text-small group-open:border-ink [&::-webkit-details-marker]:hidden">
        {etiqueta}: <span className="font-medium">{valor}</span>
        <IconoChevron className="size-3.5 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className={`absolute top-full left-0 z-30 mt-2 flex flex-col gap-3 border border-line bg-surface p-3 shadow-popover ${ancho}`}>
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
        <div className="w-80 min-w-55 flex-initial">
          <Buscador datos={datos} id="desktop" />
        </div>
        <Operacion datos={datos} tono="claro" />
        <Desplegable etiqueta="Tipo" valor={resumenDeSeleccion(tipos, filtros.propertyType ?? [], "Todos", "tipos")} ancho="w-64">
          <SeccionTipo datos={datos} como="casillas" />
        </Desplegable>
        <Desplegable
          etiqueta="Departamento"
          valor={resumenDeSeleccion(departamentos, filtros.department ?? [], "Todos", "departamentos")}
          ancho="w-72 max-h-120 overflow-y-auto"
        >
          <SeccionDepartamento datos={datos} como="casillas" />
        </Desplegable>
        <Desplegable etiqueta="Precio" valor={resumenDePrecio(filtros)} ancho="w-80">
          <SeccionPrecio datos={datos} titulo={false} />
        </Desplegable>
        <Desplegable etiqueta="Dormitorios" valor={resumenDeDormitorios(filtros)} ancho="w-80">
          <SeccionDormitorios datos={datos} titulo={false} />
        </Desplegable>
        <button
          type="button"
          popoverTarget={PANEL_DESKTOP}
          className="flex h-11 items-center gap-2 border border-ink bg-surface px-3.5 text-small font-medium hover:bg-canvas"
        >
          <IconoAjustes className="size-4" />
          Más filtros
          <Contador n={enElPanel} />
        </button>
      </div>

      <div
        id={PANEL_DESKTOP}
        popover="auto"
        aria-labelledby={`${PANEL_DESKTOP}-titulo`}
        className={`fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-135 flex-col border-0 bg-surface p-0 text-ink shadow-drawer open:flex ${FONDO_DE_PANEL}`}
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
        <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-7 pt-6 pb-8">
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
      </div>
    </form>
  );
}
