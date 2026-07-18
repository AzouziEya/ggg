/**
 * Planificateur : Lundi / Mercredi / Vendredi à 9h00 (Europe/Paris).
 *
 * Par défaut : génère un brouillon et te prévient (tu relis + publies).
 * Avec LINKEDIN_AUTOPUBLISH=true : publie automatiquement dans la foulée.
 *
 * ⚠️  Ce process doit tourner sur une machine ALLUMÉE aux horaires (ton PC,
 *     un petit VPS, un Raspberry Pi...). Il ne tourne pas "dans le cloud" tout seul.
 *     Garde-le lancé :  npm run li:schedule   (idéalement via pm2 / un service).
 */
import cron from "node-cron";
import { generateDraft, nextTopic } from "./pipeline";
import { publishPost } from "./publisher";

const TZ = process.env.LINKEDIN_TZ || "Europe/Paris";
const AUTOPUBLISH = process.env.LINKEDIN_AUTOPUBLISH === "true";
const CRON = process.env.LINKEDIN_CRON || "0 9 * * 1,3,5"; // Lun, Mer, Ven à 9h

async function runOnce() {
  const when = new Date().toLocaleString("fr-FR", { timeZone: TZ });
  console.log(`\n⏰ [${when}] Déclenchement du post programmé.`);
  try {
    const sujet = nextTopic();
    if (!sujet) {
      console.warn(
        "⚠️  Plus de sujet disponible dans config/topics.json. Ajoutes-en pour continuer."
      );
      return;
    }
    const draft = await generateDraft(sujet);
    if (AUTOPUBLISH) {
      console.log("🚀 Publication automatique…");
      await publishPost(draft.text, true);
    } else {
      console.log(
        `📝 Brouillon prêt : ${draft.file}\n` +
          `   Relis-le puis publie :  npm run li:publish -- "${draft.file}"`
      );
    }
  } catch (e) {
    console.error("❌ Échec du run programmé :", e instanceof Error ? e.message : e);
  }
}

if (!cron.validate(CRON)) {
  console.error(`❌ Expression cron invalide : ${CRON}`);
  process.exit(1);
}

cron.schedule(CRON, runOnce, { timezone: TZ });

console.log(
  `✅ Planificateur actif.\n` +
    `   Rythme : ${CRON}  (${TZ})  → Lun / Mer / Ven 9h00 par défaut\n` +
    `   Mode   : ${AUTOPUBLISH ? "PUBLICATION AUTO" : "brouillon + validation manuelle (recommandé)"}\n` +
    `   Laisse ce process tourner. Ctrl+C pour arrêter.`
);

// Option : générer un post immédiatement au démarrage pour tester (RUN_NOW=true)
if (process.env.RUN_NOW === "true") runOnce();
