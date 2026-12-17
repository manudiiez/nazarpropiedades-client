# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev     # dev server (Turbopack) on http://localhost:3000
npm run build   # production build
npm run start   # serve the production build
npm run lint    # eslint (flat config, eslint-config-next core-web-vitals + typescript)
```

Type checking: `npx tsc --noEmit` (tsconfig is `noEmit`; there is no `typecheck` script).

There is no test framework installed — no test runner, no test files. Don't invent a test command; if tests are needed, pick and install a runner first and say so.

## State of the project

This is the `client` half of a real-estate site (NazarPropiedades). The **data layer is built** (`lib/domain`, `lib/data`, `lib/forms`, `lib/actions`) and tested — see "Capa de datos" below. The UI routes work against the data layer, and their **visual design** comes from Claude Design, page by page — see "Design system (Claude Design)" below for the tokens, breakpoints and which pages are done.

The API lives in the sibling `api` repo (FastAPI) and is a separate repository; this folder has no backend.

## Design system (Claude Design)
<!-- Configuración de la skill diseno-a-codigo. Se lee en cada ejecución. No borrar. -->
- Proyecto de diseño: https://claude.ai/design/p/c94210dd-44c9-44e7-a4bf-4425267d1593 (dirección 6b "Piedra y luz"; cada página tiene archivo Mobile y Desktop)
- Enfoque: mobile-first
- Estilos: tailwind
- Breakpoints: base ≤734px · md ≥735px · lg ≥1069px · xl ≥1441px
- Issues: sí (design system #54 · home #55 · propiedades #56 · propiedad #57 · propietarios #58 · contacto #59)
- Tokens: `app/globals.css` (bloque `@theme`); verificación visual en `/styleguide` (404 en producción)
- Páginas planificadas: home, propiedades, propiedad, propietarios, contacto
- Páginas implementadas: home (`app/page.tsx`, #55), propiedades (`app/propiedades/page.tsx`, #56), propiedad (`app/propiedad/[id]/[[...slug]]/page.tsx`, #57, archivo definitivo "Propiedad 6b Revision"), propietarios (`app/propietarios/page.tsx`, #58, archivo definitivo "Propietarios 6b Revision"), contacto (`app/contacto/page.tsx`, #59, archivo definitivo "Contacto 6b Revision")
- Componentes compartidos: `components/ui/` (`estilos.ts`: `BOTON`, `LINK`, `CAMPO` · `contenedor.tsx`: `Contenedor`, `TituloDeSeccion` · `iconos.tsx`), `components/layout/` (`Encabezado` flotante/normal/barra, `Pie` en el layout, `BotonWhatsapp`, `EnlaceDeWhatsapp`), `components/guardados/` (favoritos y búsquedas guardadas: `BotonFavorito`, `BotonGuardados` del header, `GuardarBusqueda`), `components/propiedades/tarjeta-de-propiedad.tsx` (la tarjeta de home, listado y relacionadas), `components/formulario-de-consulta.tsx` (ya con el diseño; `AREA_DE_TEXTO` en `estilos.ts`; exporta `Campo`, `MensajeDeError` y `LARGOS` para otros formularios), `components/propiedades/mapa/comun.ts` (estilo del mapa, `circulo`, `token`). Utilidad `sin-barra` (tiras con scroll horizontal) en `globals.css`. Lo específico de una página va en `components/<página>/`.
- Contenido editorial (lo que no viene de la API: fotos de referencia, cifras, reseñas, búsquedas sugeridas): `lib/contenido/`, con `TODO` donde falta el dato real
- **Datos de contacto (email, WhatsApp, teléfono, dirección, horarios, redes, corredor): siempre de variables de entorno, nunca escritos en el código.** Se leen con `getContacto()` (`lib/config.ts`) detrás de `await connection()`; los links de WhatsApp van con `EnlaceDeWhatsapp`, que ya resuelve eso

### Reglas
- Todo estilo usa los tokens; nunca valores hardcodeados (hex, px sueltos, `text-[17px]`). Un valor nuevo se agrega como token, no inline.
- Respetar el enfoque y los breakpoints de arriba en toda página nueva.
- Reutilizar componentes compartidos antes de crear nuevos.
- **Los defaults de Tailwind están reseteados** (`--color-*: initial`, `--text-*: initial`, etc.): `text-gray-500`, `text-lg`, `shadow-md`, `rounded-lg` o `sm:` **no existen** y no generan nada, sin error. Si una clase "no hace nada", lo primero es ver si es un token del sistema.
- **Tamaños por rol, no por número**: `micro` 12 · `caption` 13 · `small` 14 · `ui` 15 · `body` 16 · `body-lg` 17 · `lead` 18 · `title-sm` 20 · `title` 22 · `title-lg` 24 · `heading-sm` 26 · `heading` 30 · `heading-lg` 36 · `display-sm` 40 · `display` 44 · `display-lg` 56. Un título responsive combina dos tokens (`text-heading lg:text-display`).
- **Colores semánticos**: `ink`, `ink-soft`, `muted`, `canvas`, `surface`, `line`, `line-soft`, `line-strong`, `stone`, `accent`, `whatsapp`, `warning`, `white`. Overlays y transparencias con modificador de opacidad (`bg-ink/72`, `bg-white/94`), no con colores nuevos.
- **Esquinas rectas**: el sistema no tiene radios salvo `rounded-full` (círculos y píldoras) y `rounded-xs` (etiquetas). Jost solo en 300/400/500: no hay `font-semibold` ni `font-bold`.
- **Espaciado**: la escala de 4px de Tailwind (`p-4.5` = 18px vale). Contenedores: `max-w-prose` (480), `max-w-narrow` (720), `max-w-content` (1280).
- Las fotos de referencia del diseño (Unsplash) no son contenido del sitio: van con `unoptimized` y marcadas con `TODO` hasta que haya fotos propias en `public/` (así no se abre `remotePatterns` a otro host por algo provisorio).
- **No se pisan clases de una variante de `BOTON` desde afuera** (`${BOTON.oscuro} h-11`): con dos utilidades de la misma propiedad gana la que Tailwind emite última, no la última del string. Pasó con `hidden` + `inline-flex` (el botón de WhatsApp del header aparecía en mobile). Si hace falta otra medida, es otra variante en `estilos.ts`.
- **Lo que el diseño muestra y la API no tiene, se omite antes que inventarlo**: cantidad de fotos y etiquetas "Reservada"/"Bajó de precio" en la tarjeta, filtros que la API no soporta. **Si hace falta un cambio en el endpoint público, se le pide a la sesión `api`** (crea el issue y la rama del repo `api`), no se resuelve en el front.
- **Menús, paneles y modales van en `Capa`** (`components/ui/capa.tsx`), no en un `popover` suelto ni en un `<details>`. El cierre automático del popover con un clic afuera **no se come ese clic**: sigue de largo y activa lo de abajo (un link, una tarjeta), y el `::backdrop` no lo frena. `Capa` hace que el popover sea la pantalla entera (fondo `bg-ink/60` + `backdrop-blur-fondo`) con el panel adentro: el clic afuera cae en la capa y solo cierra. Además va en la capa superior, encima de la barra de filtros fija (con `<details>` el menú mobile quedaba debajo). Los desplegables de la barra de desktop (`<details>`) cortan el clic afuera en captura por lo mismo.
- **La `PropertyCard` del proyecto de diseño es de una iteración anterior** (Inter, radio 12px, negrita 700): no respeta 6b. Todas las páginas usan `TarjetaDePropiedad`. Un dato de contacto no configurado no se dibuja.

## Stack specifics that matter

- **Next.js 16.4.6 / React 19.3, App Router.** Per `AGENTS.md`, this Next version has breaking changes relative to older knowledge. Before writing routing, caching, or data-fetching code, read the relevant guide under `node_modules/next/dist/docs/01-app/` instead of relying on memory. `AGENTS.md` is regenerated by `next dev`, so leave that block alone.
- **`cacheComponents: true`** in `next.config.ts` — caching is explicit per component/function, and dynamic data access has to be handled deliberately. Check the docs for `use cache` semantics before adding fetches.
- **`partialPrefetching: true`** and `experimental.agentFeedback: true` are also enabled.
- **Tailwind CSS v4**, imported with `@import "tailwindcss"` in `app/globals.css` and compiled through the `@tailwindcss/turbopack` loader configured in `next.config.ts`. There is **no `tailwind.config.js` and no PostCSS config** — design tokens live in the `@theme` block in `globals.css` (see "Design system" above). Adding a Tailwind config file or a postcss pipeline would fight the existing setup.
- **Typed route props are global**: `app/layout.tsx` uses `LayoutProps<"/">`, generated by the Next TS plugin. Use `PageProps<"/route">` / `LayoutProps<...>` rather than hand-written props types.
- **Path alias** `@/*` maps to the project root (not `src/`), e.g. `@/app/...`.

## Capa de datos

Toda lectura y escritura contra la API pasa por `lib/data`. **Los componentes no hacen `fetch` ni conocen la URL de la API.**

```
lib/domain/      tipos del dominio, no saben de dónde vienen los datos
lib/data/
  queries.ts     ← lo único que importa la UI. Ninguna función lanza.
  failures.ts    ← traducción de cualquier error a algo mostrable
  index.ts       ← factory: elige implementación según DATA_SOURCE
  http/          ← implementación contra la API, con `use cache`
  mock/          ← implementación con fixtures, sin red
lib/filters/     traducción entre la URL del sitio y `ListingFilters`
lib/forms/       parseo de FormData y estado de formularios (sin Next, testeable)
lib/actions/     Server Actions
```

### Reglas

- **La UI importa de `lib/data/queries`**, no de `lib/data/http` ni de `lib/data/mock`.
- **Ninguna función de `queries.ts` lanza**: devuelven `DataResult<T>`, que es `{ok: true, data}` o `{ok: false, failure}`. La `failure` trae `title` y `message` en español, listos para mostrar.
- **Un listado vacío y un detalle inexistente NO son fallas**: son estados válidos (`items: []`, `data: null`). La UI muestra "no encontramos propiedades" o llama a `notFound()`.
- Las secciones accesorias (relacionadas, destacadas) usan `attemptOr` y degradan a `[]`: la página se muestra igual sin ese bloque. La falla igual se loguea.
- **Las opciones de los filtros salen de `getFacets()`**, nunca de listas en el front. El catálogo (`getCatalog()`) sirve para resolver etiquetas y para formularios donde hace falta el universo completo. Si una etiqueta está mal escrita, se corrige en la API.

### Trampas del contrato que ya costaron entender

- `price` y `expenses` llegan como **string** (`"845000.00"`), y los valores del JSONB también (`"bedrooms": "3"`). Los mappers los convierten; nada de esto llega como string al dominio.
- **El detalle no es un superconjunto del listado**: no trae `key_attributes` (lo reemplaza `attributes` enriquecido). Por eso `Listing` no extiende `ListingSummary`.
- `search` busca **solo** en barrio/calle y dirección, no en título ni descripción. En el dominio el campo se llama `addressQuery` para que la UI no prometa de más.
- `full_address` llega en MAYÚSCULAS; el mapper la normaliza.
- Provincia, departamento y zona son **slugs**; las etiquetas se resuelven contra el catálogo al mapear.
- `sort: "menor_precio"` ordena **mezclando monedas** (la API no convierte). Si se ordena por precio, conviene forzar una moneda.
- Sin resultados, `totalPages` es **0**, no 1: no hay que dibujar paginador.
- `fuente: "propiedad_individual"` **exige** `listingId` en el formulario de consultas.
- **Los `instanceof` no sobreviven a `use cache`**: React reconstruye el error y pierde las propiedades propias. En `failures.ts` se discrimina por `error.name`. No refactorizar a `instanceof`.

### Formateo

Precios, superficies, atributos y fechas se formatean en `lib/format`, con funciones puras. **Ningún componente formatea números por su cuenta**: si eso se duplica, cada sección termina con su propio criterio.

- **La moneda nunca se muestra sin su símbolo o código, y nunca se convierte.** La API no convierte, y hacerlo acá implicaría una cotización que nadie mantiene. USD va como `USD 320.000`, ARS como `$ 450.000`, sin decimales.
- **Un alquiler lleva "por mes"** (`formatearPrecioPorMes`, que usa `isRental`): mostrar un alquiler como precio total es un error de lectura caro.
- **Un precio en 0 no es un precio**: se muestra `Consultar precio`, porque "$ 0" parece un error del sitio.
- **Lo que no se puede mostrar devuelve `null`**, no `""`: así el componente no dibuja la línea en lugar de dibujarla vacía. Vale para las expensas ausentes y para los atributos sin valor.
- **El sufijo lo manda la API** en cada atributo; no se inventa. El `0` y los booleanos se muestran (`Sí`/`No`): "sin cochera" es un dato, no ausencia de dato.
- **Las claves de `keyAttributes` varían por propiedad** y el tipo es `Partial`: todo formateador que las consuma maneja `undefined`, que es el caso normal.
- **La hora no se lee en el render de un componente.** `new Date()` durante el prerender rompe con `blocking-prerender-current-time`: Next descarta el intento y vuelve a renderizar la ruta entera (apareció en el log con el listado y la ficha ya hechos). La página declara el acceso dinámico con `await connection()`, lee la hora una vez y la baja por props; por eso `formatearFecha` y `formatearPublicacion` reciben `ahora`.
- **Las fechas van relativas hasta 30 días** y absolutas después: nadie lee "hace 237 días". `formatearFecha` recibe `ahora` como parámetro para poder testearlo. Ojo: en español `numeric: "auto"` devuelve "ayer" y "anteayer", no solo "hace N días", así que la preposición de "Publicado …" no se puede decidir con un `startsWith("hace")`.

### Filtros en la URL

`lib/filters` traduce en los dos sentidos: `filtrosDesdeSearchParams(params, catalog)` → `{filtros, descartados}` y `searchParamsDesdeFiltros(filtros, pagina)` → `URLSearchParams`. Los nombres de los params están en `PARAMS`; la UI no escribe strings sueltos.

- **Los params están en español y no son los de la API** (`operacion`, `tipo`, `precio_max`, no `condition`, `property_type`, `price_max`). La URL se comparte por WhatsApp y la indexa Google: es parte del producto. La traducción a la API vive aparte, en `lib/data/http/filters-to-query.ts`.
- **Los enums que el front define traducen su valor** (`operacion=venta`, `antiguedad=a-estrenar`, `dormitorios=5-o-mas`). Los valores respaldados por el catálogo —tipo de propiedad, provincia, departamento, zona, amenities— **viajan con su slug** (`tipo=house`, `zona=chacras_de_coria`): son 16, 215 y 44 valores que cambian sin avisar, y un diccionario local para traducirlos es el bug de las amenities otra vez.
- **Multi-valor repetido, no separado por comas**: `?tipo=house&tipo=ph`.
- **Un valor inválido se ignora, nunca falla.** Es lo contrario de `validateFilters`, y es a propósito: una URL puede ser un link de hace un año. Lo descartado vuelve en `descartados` (`{param, valor, motivo}`) para poder avisar "ignoramos un filtro que ya no existe". Invariante: lo que sale de acá nunca hace lanzar a `validateFilters`.
- **Los defaults no se serializan**: `orden=reciente` y `pagina=1` se omiten, para que haya una sola URL por contenido. Al parsear, `sort` siempre queda definido (`reciente`), así una URL sin orden y otra con el orden por defecto dan el mismo objeto.
- **El tamaño de página no viaja en la URL.** `paginaDesdeSearchParams` devuelve siempre `limit: DEFAULT_PAGE_SIZE`: exponerlo sería `?limit=100` gratis y la misma lista en N URLs.
- `searchParams` es una API dinámica: **no se lee dentro de un scope con `use cache`**. La página la resuelve y le pasa el objeto a estas funciones, que son puras.

### Listado `/propiedades`

`app/propiedades/page.tsx` es la primera ruta que consume la capa de datos. `app/propiedades/consulta.ts` traduce la URL una sola vez (`resolverConsulta`) y los componentes de `components/propiedades/` solo renderizan.

- **La página no hace `await` de nada.** La cáscara se prerenderiza estática y todo lo que depende de `searchParams` va en `<Suspense>`; si no, el build falla con `blocking-prerender-dynamic`. Son **tres boundaries**: el header (subraya Comprar/Alquilar según la operación filtrada), los filtros (lecturas cacheadas, llegan primero) y los resultados. `resolverConsulta` se llama una vez y la **misma promesa** se le pasa a las tres secciones, así el parseo y las lecturas no se hacen dos veces.
- **Las opciones de los combos salen de `getFacets()`**; el catálogo es el respaldo cuando facets falla (filtro sin conteos antes que sin filtro) y la **única** fuente de las amenities, que facets no trae. Las opciones con `count: 0` van deshabilitadas **con** su conteo; si el valor venía marcado en la URL, no se deshabilita: hay que poder destildar el filtro que dejó la lista en cero.
- **El submit es una Server Action (`lib/actions/filtros.ts`), no un `<form method="get">`.** Un form GET manda también los campos vacíos, así que buscar sin tocar nada deja `?direccion=&precio_min=&…`: dos URLs para la misma lista, y la URL es parte del producto. La acción hace FormData → filtros → URL canónica → `redirect`. Funciona sin JavaScript (POST + 303).
- **Ubicación progresiva**: se ofrecen los departamentos de todas las provincias con publicaciones (hoy, Mendoza) y, debajo, las zonas **solo de los departamentos elegidos**. Las 215 zonas juntas no son un filtro, y cada submit trae el nivel siguiente, así que tampoco necesita JavaScript. La provincia, si viene en la URL, viaja en un campo oculto.
- **La barra de filtros son DOS formularios** (`components/propiedades/filtros/`): mobile/tablet (todo en una hoja que sube) y desktop (desplegables + panel "Más filtros"), y se ve uno solo. Un campo repetido en un mismo formulario mandaría dos valores y destildar uno no destildaría el otro. Lo que un formulario no edita (provincia, orden) va en **campos ocultos**: el submit arma la URL solo con lo que recibe, y sin eso aplicar el precio borraría el orden. Por lo mismo, el "Ordenar" es su propio formulario con todos los filtros ocultos.
- **Sin JavaScript todo funciona**: los desplegables son `<details>` con su botón "Aplicar", y los paneles van en `Capa` (popover nativo con `popoverTarget`: abren y cierran con Esc sin JS; con JS, también con un clic afuera que no activa lo de abajo). `MejorasDelFiltro` solo agrega: aplicar al elegir (`data-envio-automatico`: la operación y el orden) y que los desplegables se comporten como menús. La lupa del buscador es el **primer** botón de envío del formulario: Enter envía con el primero, y los "Aplicar" de desplegables cerrados no cuentan en todos los navegadores.
- **Operaciones**: la barra muestra Venta y Alquiler (y la elegida si es otra); las demás con publicaciones (temporario, permuta…) van en el panel, como radios del **mismo `name`**: es un solo grupo, elegir una desmarca la de la barra. Con las cuatro en la barra, en mobile "Tipo" y "Más filtros" quedaban fuera de la pantalla.
- **"Cargar más" suma la página siguiente sin recargar** (`Resultados`, Server Action `cargarPagina` en `lib/actions/listado.ts`, que valida la página y pasa la query por el mismo parseo que la URL). Sin JavaScript es un link a `?pagina=N+1`, que reemplaza en vez de sumar. La URL no cambia al sumar: recargar vuelve a la primera página.
- **Favoritos y búsquedas guardadas viven en el navegador** (localStorage, `lib/guardados.ts` + `components/guardados/`), sin cuenta y sin alertas: decisión del issue #56. Todo lo que se lee de localStorage se valida (lo pudo escribir otra versión del sitio o el visitante) y una búsqueda guardada solo puede ser una URL de `/propiedades`. Las propiedades de favoritos se piden recién al abrir el panel, con `propiedadesFavoritas` (ids validados y acotados).
- **Ordenar por precio fuerza una moneda** (`lib/filters/orden.ts`), elegida entre las que tienen publicaciones según `facets.priceRange`. La moneda forzada **viaja en la URL** y se avisa al lado del control: así el link compartido reproduce la lista que se vio.
- **Las etiquetas de los controles que el front define** (antigüedad, "5 o más", orden, secciones de amenities) están en `lib/filters/opciones.ts`, y su `value` se calcula con los mismos codificadores que `searchParamsDesdeFiltros` (`EN_URL`). Un diccionario aparte en el componente se desincroniza y el filtro se dibuja bien pero no filtra.
- **Tres pantallas vacías distintas, y confundirlas miente**: una falla de datos (`FallaDeDatos`, con reintentar), cero resultados (`SinResultados`, con un botón por filtro para soltarlo, guardar la búsqueda y WhatsApp) y una página más allá del final (`PaginaFueraDeRango`, porque sí hay resultados, están en la página 1). Sin resultados el título **no** dice "no hay propiedades en Capital": puede haberlas, solo que no con todos los filtros juntos. El diseño muestra cuántas daría cada ajuste; eso es una búsqueda extra por filtro contra el límite de 60/min, así que va sin conteo.
- **Mapa** (`components/propiedades/mapa/`): MapLibre + mapas de **OpenFreeMap** (sin API key ni cuenta; decisión del issue #56). Desktop: lista al 60% y mapa fijo al 40%, con "Grilla" para sacarlo; mobile: botón Mapa/Lista abajo. Se monta **un solo** mapa según el ancho. Los pines salen de `getMapPoints` (`GET /public/listings/map`): TODA la búsqueda, no la página, con tope de 500.
  - **La ubicación es siempre la exacta** (issue #72, API #80: se quitó la "aproximada con rango"): cada punto es un pin, todos iguales. Una propiedad sin mapa no viene: el mapa dice cuántas no muestran ubicación.
  - **"Buscar en esta zona"** manda el rectángulo por la misma Server Action (`?area=sur,oeste,norte,este`, 4 decimales). La API compara contra la coordenada **publicada**: con área activa, una propiedad sin coordenada publicable no aparece tampoco en la lista.
  - **MapLibre 5, no 6**: la 6 carga el worker como un ES module aparte que el bundler no resuelve ("Worker failed to load"). Subir de versión exige servir el worker y `setWorkerUrl`.
  - `maplibre-gl.css` le pone `position: relative` al contenedor del mapa: por eso va adentro de una caja absoluta. Los colores del mapa (canvas) se leen de las variables CSS de los tokens.
- **Filtros del issue API #44**: características (`caracteristicas`, valores de `catalogs.features` / `facets.features`, AND), expensas máximas con moneda (ARS por defecto; sin monto la moneda se descarta), superficie cubierta y `orden=mayor_superficie`. La tarjeta muestra `photoCount` (solo fotos procesadas). Sin "apto profesional" ni búsqueda por código: no existen en la API.
- **La tarjeta usa `coverPhoto.url`, no `thumbnailUrl`**: la miniatura mide 400x300 y `w=400` no es un ancho permitido. `coverPhoto` puede ser `null` con la propiedad publicada (el worker de imágenes todavía no corrió): va un placeholder.

### Detalle `/propiedad/[id]/[[...slug]]`

La ficha. Es la página que indexa Google y la que se comparte, así que las decisiones son distintas a las del listado. Diseño: "Propiedad 6b Revision" (#57); componentes en `components/propiedad/`.

- **Galería (`Medios`)**: un solo DOM para todos los anchos. En mobile es un carrusel con scroll-snap (se desliza sin JS; el JS solo mueve el contador) y desde desktop ese mismo carrusel queda en su primer elemento como celda grande de la grilla: la foto principal se pide una vez. La ampliada va en `Capa` y su tira también es scroll-snap. El **video** es el primer elemento (póster = primera foto); con YouTube/Vimeo se reproduce adentro (`lib/medios.ts`, iframe recién al tocar play), si no se abre afuera. **360°** es un botón solo si hay `tour360Url` y abre afuera. El **plano** del diseño no existe en la API: no se dibuja. Tampoco "Apto crédito" ni precio anterior.
- **Mapa de la ficha**: con `showMap` y coordenadas, un pin en el punto exacto y la dirección completa (`getUbicacionPublicada`). Sin mapa, la zona en texto.
- **El formulario pide nombre y apellido por separado**, aunque el diseño muestra "Nombre" y "Teléfono o email": la API exige `apellido` y `numero`. "Coordinar visita"/"Visitar" es un link a `?motivo=visita#consulta`, que precarga el mensaje (sin JS también).
- La descripción se pliega en mobile con un checkbox `peer` (CSS): el texto completo está siempre en el HTML.
- Mobile tiene header propio (volver, logo, compartir, guardar) y barra fija abajo (llamar si hay `CONTACTO_TELEFONO`, visitar, WhatsApp); desktop usa `Encabezado` barra + columna de contacto fija. "Volver a resultados" hace `router.back()` solo si se llegó desde `/propiedades`.

- **La URL canónica es `/propiedad/{id}/{slug}` y el slug es decorativo.** La API no tiene slug: lo único que identifica la propiedad es el id. El slug se arma en `lib/format/propiedad.ts` a partir del **título compuesto** (tipo + operación + zona) y **no** de `title`, que el CRM edita: si dependiera de `title`, cambiarlo movería la URL de una propiedad ya compartida. El segmento es un catch-all **opcional** para que `/propiedad/{id}` resuelva —los `sibling_listings` llegan sin tipo ni ubicación y no pueden armar el slug— y redirija al canónico.
- **El contenido va en un `<Suspense>`.** Sin boundary, el HTML sale con la cáscara vacía y la ficha entera se renderiza en el cliente desde el payload de RSC (verificado: 59 KB de HTML con boundary, 13 KB sin él). En esta página eso no es un detalle.
- **`notFound()` no devuelve un 404 de HTTP.** Con `cacheComponents` la respuesta arranca con 200 en cuanto sale la cáscara; lo que mantiene la URL fuera del índice es el `<meta name="robots" content="noindex">` que Next agrega en el stream. Un 404 duro exigiría chequear en Proxy, y ahí no se sabe si el id existe sin pedirle la propiedad a la API en cada request. Mismo mecanismo para el redirect del slug, que viaja en el stream.
- **`showMap` manda sobre las coordenadas**: con `showMap: false` no se dibuja mapa aunque haya lat/lng, y no se publican las coordenadas en ningún lado (tampoco en el JSON-LD).
- **Los booleanos del JSONB llegan capitalizados como en Python** (`"True"`, no `"true"`): sin eso la ficha mostraba "Piscina: True". Se convierten en el mapper.
- **Algunos atributos traen el valor del enum en crudo** (`garage_type: "garage_doble"`). La etiqueta y el sufijo sí vienen listos, pero el valor no tiene endpoint que lo traduzca: `lib/format/atributos.ts` normaliza solo lo que tiene pinta de slug (todo minúscula, sin espacios) para no tocar lo que el CRM escribió a mano. Lo correcto es que la API mande la etiqueta del valor.
- **Los nombres de las secciones los pone el front** (`lib/format/secciones.ts`), porque la API manda la clave (`dimensions`, `amenities_comfort`) y no hay endpoint que devuelva su nombre. Es la única excepción a "las etiquetas vienen de la API", y una sección desconocida se degrada con `humanize`. El orden de las secciones es el de la respuesta: la API ya ordena por prioridad.
- Los tres bloques de atributos (`attributes`, `amenities`, `nearbyZones`) **pueden venir vacíos** si no hay strategy para ese par (tipo, condición): cada bloque decide no dibujarse. Las relacionadas van en su propio `<Suspense>` y degradan a nada.

### PDF de la ficha `/propiedad/[id]/ficha.pdf`

Resumen descargable de la propiedad (issue #88). Diseño: Claude Design, "PDF de la propiedad"; código en `lib/pdf/`, ruta en `app/propiedad/[id]/ficha.pdf/route.ts`, botón "Descargar PDF" junto a Compartir y Guardar (`BarraDeFicha` en desktop, ícono en `EncabezadoDeFichaMobile`).

- **Se genera en el front, no en la API**: el formateo, los nombres de sección, la regla de `showMap`, la URL canónica y el contacto viven acá. Generarlo en Python era duplicar todo eso. Si algún día el CRM necesita el mismo PDF, ahí sí conviene moverlo a la API.
- **`@react-pdf/renderer`, no Chromium**: un archivo que se descarga igual en todos los celulares, sin sumar cientos de MB a la imagen. react-pdf no lee CSS: los tokens están copiados en `lib/pdf/tokens.ts` (si cambia `globals.css`, cambia ahí), y la tipografía son los `.woff` de Jost en `lib/pdf/fuentes/`, que se suman al trace de `standalone` con `outputFileTracingIncludes` (se leen del disco, no se importan).
- **`modelo.ts` decide, `documento.tsx` dibuja.** El modelo es puro y usa los mismos formateadores de la ficha ("por mes", "Consultar precio", sufijos, `showMap`).
- **Las fotos se bajan y achican en el server** (`fotos.ts`, `sharp` a 900px JPEG): react-pdf no lee WebP y con las de 1400px el PDF pesaba decenas de MB. Solo se piden URLs de R2 (`esFotoDeR2`, la misma lista que `images.remotePatterns` en `lib/imagenes-remotas.ts`), tope de 30, de a 4, con timeout. Una que falla se saltea.
- **El caché tiene como clave la propiedad entera** (`use cache` + `cacheLife("hours")` en `generar.tsx`): cuando el CRM cambia algo, la lectura cacheada por minutos trae otros datos y el PDF se regenera solo. Sin caché tarda unos 4 s; cacheado, milisegundos.
- **El QR lleva a `{SITE_URL}/propiedad/{id}/{slug}`**, pero el link impreso es el corto, `sitio/propiedad/{id}` (la ficha redirige al canónico): la URL entera es una sola "palabra" que react-pdf no corta y se salía del recuadro, y nadie tipea un slug. Sin `SITE_URL` el PDF sale sin QR antes que con un link roto.
- **Acá sí hay 404 de HTTP** (un route handler no hace streaming de una cáscara) y `X-Robots-Tag: noindex`: el PDF no compite con la ficha en Google.
- Trampas de react-pdf que ya costaron: un `lineHeight` heredado por un `<Text render>` (el número de página) hace que no se dibuje; un `lineHeight` sin unidad se resuelve contra el `fontSize` del propio `<Text>`, así que va con su `fontSize` (heredado quedaba el doble de alto); y un pie `fixed` anclado con `bottom` aparece arriba en las páginas que salen de partir el contenido. El pie va con `top` y alto fijo.

### Propietarios `/propietarios`

Para quien quiere vender, alquilar o tasar. Diseño "Propietarios 6b Revision" (#58); componentes en `components/propietarios/`, textos en `lib/contenido/propietarios.ts`.

- **El pedido es una consulta con `fuente: "trabajar_con_mi_propiedad"`**, por la Server Action `enviarPedidoDePropietario` (`lib/actions/consultas.ts`). El formulario no tiene texto libre y la API exige `descripcion`: se arma en `lib/forms/propietarios.ts` con lo elegido ("Quiere vender y tasar su propiedad (Casa)…"). La fuente y la descripción **no** se leen del formulario.
- Vender/Alquilar/Tasar son **checkboxes** (se puede elegir más de una) y no elegir ninguna no frena el envío: un contacto con su WhatsApp es un contacto. El tipo es opcional y sus opciones son el **catálogo** (el propietario puede tener un tipo que hoy no está publicado), con la etiqueta como valor porque solo termina en el texto.
- Como en la ficha, pide **nombre y apellido** (el diseño muestra solo "Tu nombre") y el email dice "(opcional)".
- La confirmación es el mismo POST → 303 → GET a `/propietarios?consulta=enviada`, con destino **fijo** (no viene del formulario). La cáscara trae el formulario sin tipos; la confirmación y las opciones llegan en el `<Suspense>` del hero.
- La reseña es la primera de `CONFIANZA` (home). Las reseñas son reales, de clientes por WhatsApp: van **sin el nombre del cliente** (pedido de la inmobiliaria), solo con la zona, y sin estrellas ni "Google", porque no son una calificación de Google.

### Contacto `/contacto`

Canales, consulta y oficina. Diseño "Contacto 6b Revision" (#59); componentes en `components/contacto/`, parseo en `lib/forms/contacto.ts`.

- **El motivo ("¿Sobre qué es?") define la fuente**: "Vender o alquilar mi propiedad" va con `trabajar_con_mi_propiedad`, el resto con `consulta_general`. Son radios; un valor inventado cae en "Otra consulta". La action es `enviarConsultaDeContacto`, con destino **fijo** (`/contacto?consulta=enviada`).
- **El texto libre es opcional**: la descripción se arma con el motivo como encabezado y el texto del visitante abajo. Por eso el `<textarea>` tiene tope `MAX_TEXTO_DE_CONTACTO` (4800), que deja lugar al encabezado dentro de los 5000 de la API.
- **Canales y oficina salen de `getContacto()`** (detrás de `connection()`, en `<Suspense>`): sin número no hay botón de WhatsApp (el respaldo de `urlDeWhatsapp` es esta misma página) y sin dirección ni horarios no hay bloque de oficina.
- **El mapa del diseño no se dibuja**: es "mapa ilustrativo" y no hay coordenadas de la oficina; un pin inventado es justo lo que un mapa no tiene que mostrar. "Cómo llegar" abre la búsqueda de `CONTACTO_DIRECCION` en Google Maps (`urlDeComoLlegar`), así que la dirección va con la ciudad.
- `/propietarios` y `/contacto` están en el sitemap como páginas fijas (`PAGINAS_FIJAS` en `app/sitemap.ts`).

### Home

`app/page.tsx`: buscador rápido, accesos a las búsquedas más comunes, destacadas y el formulario de consulta general.

- **Los bloques con datos se resuelven por request (`await connection()` antes de leer), aunque las lecturas estén cacheadas.** Parece contradecir que la home sea cacheable, y es por el Dockerfile: la imagen se construye **sin `DATA_SOURCE`** (ninguna variable de la API es build-arg, para que la misma imagen sirva staging y producción), así que en el build las lecturas fallan y degradan a vacío. Si los bloques se prerenderizaran, la cáscara quedaría horneada con cero destacadas y sin conteos **y así se serviría siempre**. Verificado: construyendo sin `DATA_SOURCE` y levantando con `DATA_SOURCE=mock`, la home servía la cáscara vacía en todos los requests. No cuesta pedidos extra: el caché sigue en los repositorios, que es lo que protege del rate limit.
- **"Explorar por zona" sale de `getDepartmentHighlights()`** (`GET /public/departments/highlights`, API #82), no de facets: cuáles departamentos, el orden, el conteo y la foto, que es la portada de la venta en USD más cara del departamento (después la de ARS, después la más reciente; `cover: null` si ninguna tiene foto → fondo `stone`). Se cachea por **horas** y la API lo guarda 6 h sin invalidarlo al publicar: el conteo puede ir atrás del listado, y está decidido así (es una vitrina). No cruzarlo con facets. La tarjeta usa `cover.url`, no `thumbnailUrl` (400px no alcanza).
- **Las destacadas salen de `getFeaturedListings()`**, no de `getLatestListings()`, aunque hoy devuelvan lo mismo: cuando la API tenga `featured` cambia esa función y la home no se toca. Usa `attemptOr`, así que una falla degrada a `[]` y la home se muestra sin el bloque.
- **Los accesos rápidos son links con los filtros en la URL** (`urlDelListado`), no botones: funcionan sin JavaScript, se comparten y los indexa Google. Los conteos salen de facets; si la lectura falla, van sin conteo.
- Las tres operaciones se ofrecen siempre, incluso con `count: 0` —esconder "Alquiler" hace parecer que la inmobiliaria no alquila—, pero un **departamento** con 0 no se ofrece: ahí el 0 no informa nada y el link promete una lista vacía.
- El `<Suspense>` de las destacadas va con `fallback={null}`: el bloque puede terminar vacío, y sin JavaScript un "Cargando…" se queda pegado donde no va a aparecer nada.

### Formulario de consulta

`components/formulario-de-consulta.tsx` usa la Server Action de `lib/actions/consultas.ts`. Dos usos con el mismo componente: la consulta general y la de una propiedad (`fuente="propiedad_individual"` + `listingId`, que la API **exige** en ese caso).

- **La confirmación es un redirect, no solo el estado del formulario.** Con `cacheComponents`, la respuesta de un POST trae la cáscara en HTML y el estado nuevo **solo en el payload de RSC**, para que lo aplique el cliente. Verificado: sin JavaScript, un envío correcto creaba la consulta y devolvía el formulario igual que antes — ni confirmación, ni datos, ni aviso. Por eso la action hace **POST → 303 → GET** con `?consulta=enviada`, que además evita que recargar reenvíe la consulta. El `permalink` de `useActionState` no alcanza: se probó y no cambia nada.
- **El destino del redirect viene del formulario, o sea del visitante**: `destinoDeConfirmacion` acepta solo rutas internas. Sin ese chequeo, `volverA=https://sitio-malo` convierte al formulario en un redirector abierto, que es phishing gratis con nuestro dominio.
- **Los atributos nativos (`required`, `type`, `pattern`, `maxLength`) duplican a propósito las reglas de `validateInquiry`**: son lo único que marca un campo mal cargado cuando no hay JavaScript, porque los errores por campo del server llegan por el payload de RSC y no se renderizan. Los del server son los que mandan, porque el endpoint es público.
- `useId` para los ids: el formulario de una propiedad y el general pueden convivir en la misma página, y dos inputs con el mismo id rompen la asociación del `<label>`.

### Metadata y SEO

`lib/seo` arma los títulos, las descripciones y los datos estructurados; cada ruta los usa en su `generateMetadata`.

- **`SITE_URL` es variable de runtime y se lee con `getSiteUrl()`, no con `getConfig()`**: `getConfig()` exige `DATA_SOURCE` y la metadata del layout se evalúa durante el build, que corre sin variables. Si falta, la metadata sale sin `metadataBase` en vez de romperse.
- **La metadata de una página prerenderizada se hornea en el build.** La home quedaba con `og:image` apuntando a `http://localhost:3000/opengraph-image` (el default de Next sin `metadataBase`), porque en el build no hay `SITE_URL`. Se arregla con `await connection()` en su `generateMetadata`. El listado y la ficha no tenían el problema: su metadata ya se genera por request.
- **El tipo de propiedad no se pluraliza en los títulos.** Las etiquetas vienen del catálogo y el plural en español no es agregar una "s" (`Local comercial` → `Local comerciales`, `PH` → `PHs`). Sin un tipo único, el título dice "Propiedades".
- **`noindex, follow` en los filtros profundos** (precio, superficie, ambientes, amenities, dirección, orden distinto del default, multi-valor, página > 1). `follow` igual: no se indexa la URL, pero las fichas se descubren desde cualquier listado.
- **Las coordenadas del JSON-LD siguen la misma regla que el mapa**: solo con `showMap`. Publicar el punto en los datos estructurados cuando la UI no muestra mapa es filtrarlo por JSON.
- **El JSON-LD se escapa con `jsonLdAHtml`**: la descripción la escribe el CRM, y un `</script>` ahí adentro cierra la etiqueta. Es XSS almacenado, no un detalle de formato.
- **`app/sitemap.ts` y `app/robots.ts` se generan por request (`await connection()`).** Si no, se prerenderizan en el build —sin variables— y quedan horneados: el robots.txt decía `Disallow: /` para siempre y producción no se indexaba nunca. Verificado con el contenedor levantado con `APP_ENV=production`.
- **Staging no se indexa**: con `APP_ENV` distinto de `production`, el robots.txt devuelve `disallow: /` y el sitemap sale vacío. El default es "no es producción": si falta la variable lo peor que pasa es que el sitio no se indexe —se ve en `/robots.txt`—, en vez de indexar staging en silencio y competir con el sitio real.
- **El robots.txt NO bloquea los listados con filtros**, aunque el issue #37 lo proponía: esas URLs ya salen con `noindex, follow`, y un `Disallow` impide que Google LEA ese noindex. Las dos cosas juntas se estorban.
- **Next no escapa el `&` de la query string en el sitemap**, así que una URL con filtros rompe el XML y Google lo rechaza entero. Se escapa en `lib/seo/sitemap.ts` antes de dárselo a Next; si alguna vez Next lo arregla, el test de `escaparParaXml` es el que avisa.
- **El sitemap enumera paginando el listado** (la API no tiene endpoint de ids), de a 100 y con tope de 20 pedidos, cacheado con `cacheLife("hours")`: lo pide un crawler, no un visitante. Si el tope queda corto, la solución es pedirle a la API un endpoint de ids, no subirlo.
- **`lastModified` se omite**: el dominio tiene `createdAt` pero no fecha de modificación, y mandar la de creación le miente a Google sobre la frescura. Cuando la API exponga `updated_at`, va ahí.
- La imagen por defecto de Open Graph la genera `app/opengraph-image.tsx` con `next/og`, que es parte de Next: no hay un PNG en `public/` que mantener. Cuando haya diseño, se reemplaza ahí.

### Caché

`use cache` va en las funciones de los repositorios, **no en `HttpClient`**: los argumentos de una función cacheada tienen que ser serializables, y ni una instancia de clase ni un `AbortSignal` lo son.

- Catálogo: `cacheLife("hours")`, tag `catalogs`.
- Listings y facets: `cacheLife("minutes")` — revalida cada minuto —, tags `listings` / `facets`.

No es una optimización: la API limita a 60/min por IP y los pedidos del server cuentan contra la IP del server. **El caché es lo que evita el 429.**

Las 215 zonas del catálogo son una lista en el **código** de la API, no una tabla: el catálogo solo cambia cuando la API se despliega. Lo que cambia al cargar una propiedad son **facets** y el listado, que revalidan cada minuto.

Por eso los combos del filtro se arman con **facets, no con el catálogo**: si el CRM carga una propiedad con un slug de zona que no está en el catálogo de la API, no va a aparecer nunca en `/catalogs` pero sí en `/facets`, con su etiqueta derivada. Facets es la verdad sobre lo que hay publicado.

### Imágenes

Las fotos vienen del bucket de Cloudflare R2 de la API, y el host está declarado en `images.remotePatterns` de `next.config.ts`. **Sin eso `next/image` responde 400 y no se ve ninguna foto**, con un error que apunta al componente y no a la configuración.

- El host es el mismo en los tres entornos; lo que cambia es el prefijo del key, que sale de `APP_ENV` en la API: `production` / `development` / `local`. Los tres están declarados, cada uno limitado a `/{entorno}/properties/**`. Nada de comodines: un `remotePatterns` abierto convierte al sitio en un optimizador de imágenes gratis para cualquiera.
- `remotePatterns` se evalúa **en build**, no en runtime. Si el bucket llegara a cambiar por entorno, la misma imagen Docker deja de servir para los dos.
- **La miniatura mide 400x300 y `400` no es un ancho permitido** por los `imageSizes`/`deviceSizes` por defecto de Next: pedirla con `w=400` da 400 Bad Request. Para las tarjetas hay que dejar que Next elija (`sizes`) o usar `384`.
- `thumbnail_url` puede ser `null`, y `cover_photo` puede ser `null` con `photos: []` aunque la propiedad sea válida: el worker de imágenes todavía no terminó. El componente tiene que mostrar un placeholder, no romperse.

### Errores en la UI

Tres boundaries en `app/`, y un componente para las fallas de datos:

| Archivo | Cubre |
|---|---|
| `app/error.tsx` | Bugs de render en cualquier ruta. Client Component (lo exige Next). |
| `app/global-error.tsx` | Un error en el layout raíz. Trae sus propios `<html>`/`<body>`. |
| `app/not-found.tsx` | Los `notFound()` y las URLs que no matchean ninguna ruta. |
| `components/falla-de-datos.tsx` | Un `DataResult` con `ok: false`. |

- **En Next 16 el prop del boundary es `retry`, no `reset`** (`reset` existe pero solo limpia el estado sin volver a pedir), y **`error` viene tipado `unknown`**: lo que se lanza en un Client Component viaja tal cual y puede no ser un `Error`. Hay que angostarlo.
- **No se muestra nunca el `message` del error.** En producción el de un Server Component ya es genérico, pero **en desarrollo llega el original**, con rutas y URLs internas. Lo que se loguea del lado del cliente es `error.digest` (`lib/ui/errores.ts`): es lo único que correlaciona lo que vio el visitante con el log del server.
- **Reintentar solo cuando sirve.** En los boundaries es `retry()`. En una falla de datos, en cambio, no hubo excepción: la página renderizó y la lectura devolvió `{ok: false}`, así que hay que volver a pedir los datos con `router.refresh()` (`components/boton-reintentar.tsx`, el único componente de cliente de esa pantalla). Si `failure.retryable` es `false`, no se ofrece el botón: reintentar devuelve lo mismo.
- **`global-error` no recibe los estilos globales** y no puede exportar `metadata`: de ahí los estilos inline y el `<title>` de React. No es desprolijidad.
- Un listado vacío y un detalle inexistente **no** son errores: `items: []` y `data: null` se resuelven con "no encontramos propiedades" o `notFound()`.

### Prerender bloqueante (`instant`)

Con `cacheComponents`, una ruta que bloquea esperando datos dinámicos **falla el build** con `blocking-prerender-dynamic`. Las salidas son envolver la parte dinámica en un `<Suspense>` (que es lo que conviene para una página de verdad) o declarar `export const instant = false` en la ruta. Apareció al probar los boundaries con rutas dinámicas; va a volver a aparecer en el listado y el detalle.

### Variables de entorno

| Variable | Para qué |
|---|---|
| `DATA_SOURCE` | `api` o `mock`. Sin valor válido, la app no arranca. |
| `API_URL` | URL de la API. Variable de **runtime**, no build-arg. |
| `SITE_URL` | URL pública del sitio, para las canónicas, el Open Graph y el QR del PDF de la ficha. Runtime. Sin ella, lo que se comparte no resuelve la imagen y el PDF sale sin QR. |
| `APP_ENV` | `production` habilita la indexación (robots + sitemap). Cualquier otro valor, o ausente, la bloquea. Mismo nombre que en la API. |
| `CONTACTO_*`, `CORREDOR_*` | Datos de contacto del header y el footer: `CONTACTO_EMAIL`, `CONTACTO_WHATSAPP` (dígitos con código de país), `CONTACTO_TELEFONO`, `CONTACTO_DIRECCION`, `CONTACTO_HORARIOS` (separados por `\|`), `CONTACTO_INSTAGRAM`/`CONTACTO_FACEBOOK` (URL https), `CORREDOR_NOMBRE` + `CORREDOR_MATRICULA` y, opcional, `CORREDOR_2_NOMBRE` + `CORREDOR_2_MATRICULA` (cada par va junto o no se muestra; `getContacto().corredores` es la lista). Runtime y opcionales: lo que falta o es inválido no se muestra. Ver `.env.example`. |

**No hay ninguna `NEXT_PUBLIC_*`.** Ningún pedido sale del browser, ni el POST del formulario (va por Server Action reenviando la IP del visitante en `X-Forwarded-For`, para que el rate limit de la API cuente por visitante). Por eso la **misma imagen `vX.Y.Z` sirve staging y producción**.

Para trabajar sin backend: `DATA_SOURCE=mock npm run dev`.

### Tests

`npm test` (Vitest). La suite de contrato (`tests/contrato.test.ts`) corre la misma batería contra las dos implementaciones y compara **invariantes**, no cantidades. Los casos de la implementación HTTP se saltean si no hay API respondiendo, así que en CI pasan 188 y se saltean 29.

<!-- flujo-github:inicio -->
## Flujo de trabajo Git / GitHub

Este repo usa la skill **`flujo-github`** (`.claude/skills/flujo-github/SKILL.md`). Cargala **siempre** antes de hacer un commit, crear o leer issues, crear ramas, abrir PRs, promover ramas o crear tags de versión.

Lo esencial:

- Ramas permanentes: `develop` (por defecto, integración) → `testing` (staging, imagen `:testing`) → `main` (versiones con tags `vX.Y.Z`).
- Nunca push directo a `develop`, `testing` ni `main`. Nunca mergear PRs: los mergea el usuario.
- Las ramas de trabajo salen de `develop`: `feat/N-slug`, `fix/N-slug`, `chore/…`. PR a `develop` con `Closes #N`.
- Commits y títulos de PR en Conventional Commits, descripción en español e imperativo.
- Al empezar: `git config core.hooksPath` debe ser `.githooks`.

### Scopes de este repo

Front-end, todavía en scaffold. Scopes previstos a medida que aparezcan las secciones:

`propiedades` (listado, filtros, detalle), `home`, `contacto`, `tasaciones`, `nosotros`, `ui` (componentes compartidos), `layout` (header/footer/navegación), `seo` (metadata, sitemap, robots), `api` (clientes HTTP hacia la API), `config` (next.config, tsconfig, eslint), `docker`, `ci`, `deps`.

Si ninguno encaja, omitir el scope antes que inventar uno nuevo.

### Comandos

- Tests: `npm test` (Vitest). Con la API local levantada corren también los casos HTTP de la suite de contrato.
- Lint: `npm run lint`
- Tipos: `npx tsc --noEmit`
- Build: `npm run build`

### Imagen Docker

`Dockerfile` multi-stage con `output: "standalone"` (ver `next.config.ts`). **No tiene build-args de configuración**: como ningún pedido sale del browser, nada de la API queda horneado en el bundle y la imagen no está atada a un entorno. `API_URL` y `DATA_SOURCE` se pasan como variables del contenedor.

Si alguna vez hace falta una `NEXT_PUBLIC_*`, hay que declararla como `ARG`/`ENV` en el `Dockerfile` y como build-arg en los dos workflows — y aceptar que la imagen deja de servir para los dos entornos.
<!-- flujo-github:fin -->
