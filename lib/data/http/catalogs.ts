import { cacheLife, cacheTag } from "next/cache";
import type { Catalog, CatalogSection, DepartmentHighlight, Facets } from "@/lib/domain";
import type { CatalogsRepository } from "../catalogs-repository";
import { HttpClient } from "./client";
import { mapCatalog, mapDepartmentHighlights, mapFacets } from "./mappers";

async function fetchRawCatalog(baseUrl: string, sections: string[]): Promise<unknown> {
  "use cache";
  // Ver el comentario en http/listings.ts: el catálogo vive en el código de la
  // API, así que lo único que acorta este TTL es la ventana en que una zona
  // recién desplegada se muestra con la etiqueta derivada del slug.
  cacheLife("hours");
  cacheTag("catalogs");
  return new HttpClient({ baseUrl }).get<unknown>("/public/catalogs", {
    // Sin `include` la API devuelve todo; con él, omite las secciones no
    // pedidas (distinto de devolverlas vacías).
    query: sections.length === 0 ? {} : { include: sections },
  });
}

async function fetchRawFacets(baseUrl: string): Promise<unknown> {
  "use cache";
  // Más corto que el catálogo: los conteos cambian cada vez que publican algo.
  cacheLife("minutes");
  cacheTag("facets", "listings");
  return new HttpClient({ baseUrl }).get<unknown>("/public/facets", {});
}

async function fetchRawDepartmentHighlights(baseUrl: string, limit: number): Promise<unknown> {
  "use cache";
  // Horas, no minutos: es la vitrina de la home y la API ya lo guarda 6 h sin
  // invalidarlo al publicar. Que una foto o un conteo queden atrasados no
  // importa; pedirlo cada minuto sí cuenta contra el límite de 60/min.
  cacheLife("hours");
  cacheTag("department-highlights");
  return new HttpClient({ baseUrl }).get<unknown>("/public/departments/highlights", { query: { limit } });
}

export function createHttpCatalogsRepository(baseUrl: string): CatalogsRepository {
  return {
    async getCatalog(sections?: CatalogSection[]): Promise<Catalog> {
      // Se ordenan para que pedir las mismas secciones en otro orden dé la
      // misma clave de caché.
      const pedidas = [...(sections ?? [])].sort();
      return mapCatalog(await fetchRawCatalog(baseUrl, pedidas));
    },

    async getFacets(): Promise<Facets> {
      return mapFacets(await fetchRawFacets(baseUrl));
    },

    async getDepartmentHighlights(limit: number): Promise<DepartmentHighlight[]> {
      return mapDepartmentHighlights(await fetchRawDepartmentHighlights(baseUrl, limit));
    },
  };
}
