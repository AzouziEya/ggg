/** Entrée utilisée par GitHub Actions : prend le prochain sujet et génère un brouillon. */
import { generateDraft, nextTopic } from "./pipeline";

(async () => {
  const sujet = nextTopic();
  if (!sujet) {
    console.error("Aucun sujet disponible dans config/topics.json — rien à générer.");
    process.exit(0);
  }
  await generateDraft(sujet);
})().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
