import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { BusquedasFrecuentes } from "@/components/home/busquedas-frecuentes";
import { Confianza } from "@/components/home/confianza";
import { ExplorarPorZona } from "@/components/home/explorar-por-zona";
import { Hero } from "@/components/home/hero";
import { RecienIngresadas } from "@/components/home/recien-ingresadas";
import { Tasacion } from "@/components/home/tasacion";
import { BotonWhatsapp } from "@/components/layout/boton-whatsapp";

// La home. Diseño: Claude Design, "Home 6b" (issue #55).
//
// La cáscara estática es el hero con el buscador, las cifras y la llamada a
// propietarios. Todo lo que depende de datos va en un `<Suspense>` y se
// resuelve POR REQUEST, con un `await connection()` antes de leer, aunque las
// lecturas estén cacheadas y podrían prerenderizarse.
//
// Eso último parece contradecir que la home sea cacheable, y es a propósito:
// la imagen Docker se construye SIN `DATA_SOURCE` (ninguna variable de la API
// es build-arg, para que la misma imagen sirva staging y producción), así que
// durante el build las lecturas fallan y degradan a vacío. Si los bloques se
// prerenderizaran, la cáscara quedaría horneada con cero propiedades y sin
// conteos, y así se serviría. Lo verificamos: construyendo sin `DATA_SOURCE` y
// levantando con `DATA_SOURCE=mock`, la home servía la cáscara vacía en todos
// los requests.
//
// No cuesta pedidos extra: el caché sigue estando donde importa, en los
// repositorios (`use cache`), que es lo que protege del rate limit de la API.
//
// Los `<Suspense>` de datos van con `fallback={null}`: cada bloque puede
// terminar vacío (la API caída degrada a `[]`), y sin JavaScript un
// "Cargando…" se queda pegado donde no va a aparecer nada.

// El título y la descripción salen del layout. Lo propio es la canónica: la
// home se linkea como "/" y con los utm de cualquier campaña, y todas son la
// misma página.
//
// El `await connection()` no es decorativo: sin él la metadata se prerenderiza
// en el build, que corre SIN `SITE_URL`, y el `og:image` quedaba horneado como
// `http://localhost:3000/opengraph-image` — el default de Next cuando no hay
// `metadataBase`. Lo verificamos en el HTML servido.
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return { alternates: { canonical: "/" } };
}

export default function Home() {
  return (
    <>
      <main className="flex flex-col">
        <Hero />
        <Suspense fallback={null}>
          <BusquedasFrecuentes variante="chips" />
        </Suspense>
        <Suspense fallback={null}>
          <RecienIngresadas />
        </Suspense>
        <Suspense fallback={null}>
          <ExplorarPorZona />
        </Suspense>
        <Confianza />
        <Tasacion />
      </main>
      <BotonWhatsapp />
    </>
  );
}
