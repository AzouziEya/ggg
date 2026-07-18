import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..");
const PROJECT_ROOT = path.resolve(ROOT, "..");

/** Charge .env.local / .env (sans dépendance) — tsx ne le fait pas seul. */
function loadEnvFiles() {
  for (const f of [".env.local", ".env"]) {
    const p = path.join(PROJECT_ROOT, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf-8").split("\n")) {
      const m = /^\s*([\w.-]+)\s*=\s*(.*)?\s*$/.exec(line);
      if (!m || line.trim().startsWith("#")) continue;
      const key = m[1];
      let val = (m[2] ?? "").trim().replace(/^["']|["']$/g, "");
      if (process.env[key] === undefined) process.env[key] = val;
    }
  }
}
loadEnvFiles();

export interface Profile {
  identite: {
    prenom: string;
    metier: string;
    positionnement: string;
    langue: string;
  };
  histoire_personnelle: string[];
  arguments_cles: string[];
  audience_cible: string;
  style: {
    ton: string;
    personne: string;
    longueur_cible_mots: [number, number];
    emojis: string;
    hashtags: string;
    hook: string;
    structure_preferee: string;
    cta: string;
    a_eviter: string[];
  };
  exemples_de_posts: string[];
}

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
}

/**
 * Charge config/profile.json (données perso). Retombe sur profile.example.json
 * s'il n'existe pas encore, avec un avertissement — le post sera générique.
 */
export function loadProfile(): Profile {
  const real = path.join(ROOT, "config", "profile.json");
  const example = path.join(ROOT, "config", "profile.example.json");
  if (fs.existsSync(real)) return readJson<Profile>(real);
  console.warn(
    "⚠️  config/profile.json introuvable — j'utilise profile.example.json.\n" +
      "   Copie-le et remplis-le avec TON histoire pour que les posts te ressemblent :\n" +
      "   cp linkedin-agent/config/profile.example.json linkedin-agent/config/profile.json"
  );
  return readJson<Profile>(example);
}

export const env = {
  anthropicKey: process.env.ANTHROPIC_API_KEY,
  model: process.env.LINKEDIN_MODEL || "claude-opus-4-8",
  // true (défaut) = validation manuelle obligatoire avant publication
  approvalRequired: (process.env.LINKEDIN_APPROVAL ?? "true") !== "false",
  // headful par défaut pour ressembler à un humain et faciliter le debug/login
  headless: process.env.LINKEDIN_HEADLESS === "true",
  sessionPath:
    process.env.LINKEDIN_SESSION ||
    path.join(ROOT, ".session", "storage-state.json"),
  userDataDir:
    process.env.LINKEDIN_USER_DATA_DIR || path.join(ROOT, ".session", "profile"),
};

export const paths = {
  drafts: path.join(ROOT, "drafts"),
  topics: path.join(ROOT, "config", "topics.json"),
  topicsExample: path.join(ROOT, "config", "topics.example.json"),
};
