/**
 * Recherche légère, sans clé API :
 *  - Google News RSS  -> pouls de l'actualité / du web sur le sujet
 *  - Reddit search JSON -> vraies discussions, angles, douleurs, formulations
 *
 * Le but n'est PAS de copier, mais de nourrir le rédacteur avec des angles
 * réels et frais pour que le post soit ancré et pas hors-sol.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/125.0 Safari/537.36";

export interface ResearchItem {
  source: string;
  title: string;
  snippet?: string;
  url?: string;
  score?: number;
}

export interface ResearchBrief {
  sujet: string;
  items: ResearchItem[];
  texte: string;
}

async function fetchText(url: string, timeoutMs = 12000): Promise<string> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "*/*" },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

async function googleNews(sujet: string, lang = "fr"): Promise<ResearchItem[]> {
  const hl = lang === "fr" ? "fr" : "en";
  const gl = lang === "fr" ? "FR" : "US";
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
    sujet
  )}&hl=${hl}&gl=${gl}&ceid=${gl}:${hl}`;
  try {
    const xml = await fetchText(url);
    const items: ResearchItem[] = [];
    const re = /<item>(.*?)<\/item>/gs;
    let m: RegExpExecArray | null;
    while ((m = re.exec(xml)) && items.length < 8) {
      const block = m[1];
      const title = decodeEntities(/<title>(.*?)<\/title>/s.exec(block)?.[1] ?? "");
      const link = /<link>(.*?)<\/link>/s.exec(block)?.[1]?.trim();
      if (title) items.push({ source: "Google News", title, url: link });
    }
    return items;
  } catch (e) {
    console.warn(`   (Google News indisponible: ${(e as Error).message})`);
    return [];
  }
}

async function reddit(sujet: string): Promise<ResearchItem[]> {
  const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(
    sujet
  )}&sort=top&t=year&limit=10`;
  try {
    const raw = await fetchText(url);
    const json = JSON.parse(raw);
    const children = json?.data?.children ?? [];
    return children
      .map((c: any) => c.data)
      .filter((d: any) => d && d.title)
      .slice(0, 8)
      .map((d: any) => ({
        source: `r/${d.subreddit}`,
        title: d.title as string,
        snippet: (d.selftext || "").slice(0, 280) || undefined,
        url: `https://www.reddit.com${d.permalink}`,
        score: d.score as number,
      }));
  } catch (e) {
    console.warn(`   (Reddit indisponible: ${(e as Error).message})`);
    return [];
  }
}

export async function research(
  sujet: string,
  lang = "fr"
): Promise<ResearchBrief> {
  console.log(`🔎 Recherche sur : "${sujet}"`);
  const [news, subs] = await Promise.all([googleNews(sujet, lang), reddit(sujet)]);
  const items = [...news, ...subs];

  const lignes: string[] = [];
  if (news.length) {
    lignes.push("### Actualité / web (Google News)");
    for (const i of news) lignes.push(`- ${i.title}`);
  }
  if (subs.length) {
    lignes.push("\n### Discussions Reddit (angles & formulations réelles)");
    for (const i of subs) {
      lignes.push(`- [${i.source}] ${i.title}${i.score ? ` (${i.score} ↑)` : ""}`);
      if (i.snippet) lignes.push(`    « ${i.snippet.replace(/\s+/g, " ")} »`);
    }
  }
  const texte = lignes.length
    ? lignes.join("\n")
    : "(Aucune donnée de recherche récupérée — le post s'appuiera sur ton profil seul.)";

  console.log(`   ${items.length} sources trouvées.`);
  return { sujet, items, texte };
}
