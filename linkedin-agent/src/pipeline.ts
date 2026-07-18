import fs from "node:fs";
import path from "node:path";
import { loadProfile, paths } from "./config";
import { research } from "./research";
import { writePost } from "./writer";

export interface Draft {
  file: string;
  text: string;
  sujet: string;
}

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/** topic -> recherche -> rédaction -> sauvegarde d'un brouillon .md */
export async function generateDraft(sujet: string): Promise<Draft> {
  const profile = loadProfile();
  const brief = await research(sujet, profile.identite.langue);
  console.log("✍️  Rédaction du post dans ta voix…");
  const text = await writePost(profile, brief);

  fs.mkdirSync(paths.drafts, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const file = path.join(paths.drafts, `${stamp}_${slugify(sujet)}.md`);
  const front = `<!--\nsujet: ${sujet}\ngénéré: ${new Date().toISOString()}\nsources: ${brief.items.length}\n-->\n\n`;
  fs.writeFileSync(file, front + text + "\n");

  console.log(`💾 Brouillon : ${file}`);
  return { file, text, sujet };
}

/** Lit le texte publiable d'un brouillon (enlève le commentaire de tête). */
export function readDraft(file: string): string {
  const raw = fs.readFileSync(file, "utf-8");
  return raw.replace(/^<!--[\s\S]*?-->\s*/, "").trim();
}

interface TopicsFile {
  description?: string;
  sujets: { sujet: string; utilise: boolean }[];
}

/** Prend le prochain sujet non utilisé dans config/topics.json, le marque utilisé. */
export function nextTopic(): string | null {
  const p = fs.existsSync(paths.topics) ? paths.topics : paths.topicsExample;
  const data: TopicsFile = JSON.parse(fs.readFileSync(p, "utf-8"));
  const next = data.sujets.find((s) => !s.utilise);
  if (!next) return null;
  next.utilise = true;
  // On n'écrit que dans le vrai fichier (jamais l'exemple)
  if (p === paths.topics) fs.writeFileSync(paths.topics, JSON.stringify(data, null, 2));
  return next.sujet;
}
