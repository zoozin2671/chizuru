"use client";
// AniList 캐릭터 검색 (무료, 키 필요 없음, 1분에 약 30회 제한). 브라우저에서 바로 부른다.
// 결과는 외형 "느낌"을 참고하는 데만 쓰고, 그 캐릭터를 그대로 그리지는 않는다.
import { searchAnime } from "./mock";
import type { AnimeCharacter } from "./types";

const ENDPOINT = "https://graphql.anilist.co";

const QUERY = `query ($search: String) {
  Page(perPage: 12) {
    characters(search: $search, sort: [FAVOURITES_DESC]) {
      id
      name { full native }
      image { medium }
      description(asHtml: false)
      media(perPage: 1, sort: [POPULARITY_DESC]) { nodes { title { romaji native } } }
    }
  }
}`;

interface Raw {
  id: number;
  name: { full: string | null; native: string | null };
  image: { medium: string | null } | null;
  description: string | null;
  media: { nodes: { title: { romaji: string | null; native: string | null } }[] } | null;
}

/** AniList 소개글에서 스포일러·마크다운을 걷어 내고 앞부분만 */
function cleanDescription(text: string | null): string {
  if (!text) return "";
  return text
    .replace(/~![\s\S]*?!~/g, "")
    .replace(/__|\*\*|<[^>]+>/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);
}

export type SearchResult = { source: "anilist" | "preview"; items: AnimeCharacter[] };

export async function searchCharacters(query: string, signal?: AbortSignal): Promise<SearchResult> {
  const q = query.trim();
  if (!q) return { source: "anilist", items: [] };
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { search: q } }),
      signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { data?: { Page?: { characters?: Raw[] } } };
    const list = json.data?.Page?.characters ?? [];
    return {
      source: "anilist",
      items: list.map((c) => {
        const title = c.media?.nodes?.[0]?.title;
        return {
          id: c.id,
          name: c.name.full ?? c.name.native ?? "?",
          nameNative: c.name.native ?? "",
          series: title?.native || title?.romaji || "",
          hair: "#c9b8d8",
          image: c.image?.medium ?? undefined,
          description: cleanDescription(c.description),
        };
      }),
    };
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    // 인터넷이 막힌 미리보기 등에서는 예시 결과
    return { source: "preview", items: searchAnime(q) };
  }
}
