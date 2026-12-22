"use client";

import { create, load, search as oramaSearch } from "@orama/orama";
import type { ArticleDocument, SearchResult } from "./types";

let db: any = null;
let dbPromise: Promise<void> | null = null;

async function ensureDB(): Promise<void> {
  if (db) return;
  if (dbPromise) return dbPromise;

  dbPromise = (async () => {
    const res = await fetch("/search-index/articles.json");
    const data = await res.json();

    db = create({
      schema: {
        id: "string",
        title: "string",
        content: "string",
        url: "string",
        author: "string",
        publishTimestamp: "number",
        publishDateStr: "string",
        views: "number",
        likes: "number",
      } as const,
    });

    load(db, data);
  })();

  return dbPromise;
}

export type SortMode = "relevance" | "time" | "views";

export async function searchArticles(
  query: string,
  sort: SortMode = "relevance"
): Promise<SearchResult> {
  await ensureDB();

  const results: any = oramaSearch(db, {
    term: query || "",
    limit: 10000,
    ...(query ? { properties: ["title", "content", "author"] } : {}),
  });

  let hits: any[] = results.hits;

  if (sort === "time" || sort === "relevance") {
    hits = [...hits].sort(
      (a, b) =>
        (b.document.publishTimestamp || 0) -
        (a.document.publishTimestamp || 0)
    );
  } else if (sort === "views") {
    hits = [...hits].sort(
      (a, b) => (b.document.views || 0) - (a.document.views || 0)
    );
  }

  return {
    hits: hits.map((h: any) => h.document as ArticleDocument),
    totalHits: results.count,
  };
}

export async function preloadIndex(): Promise<void> {
  await ensureDB();
}
