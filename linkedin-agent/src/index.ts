/**
 * CLI de l'agent LinkedIn.
 *
 *   npm run li:login                      → se connecter une fois (session sauvegardée)
 *   npm run li:run -- "mon sujet"         → recherche + rédaction → brouillon (pas de publication)
 *   npm run li:publish -- <brouillon.md>  → ouvre LinkedIn, insère le post, tu cliques Publier
 *   npm run li:publish -- <brouillon.md> --auto   → publie automatiquement
 *   npm run li:schedule                   → lance le planificateur (Lun/Mer/Ven 9h)
 */
import { generateDraft, readDraft } from "./pipeline";
import { login, publishPost } from "./publisher";

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);

  switch (cmd) {
    case "login":
      await login();
      break;

    case "run": {
      const sujet = rest.filter((a) => !a.startsWith("--")).join(" ").trim();
      if (!sujet) return fail('Donne un sujet :  npm run li:run -- "ton sujet"');
      const draft = await generateDraft(sujet);
      console.log("\n──────── APERÇU ────────\n");
      console.log(draft.text);
      console.log("\n────────────────────────");
      console.log(`\nPour publier :  npm run li:publish -- "${draft.file}"`);
      break;
    }

    case "publish": {
      const file = rest.find((a) => !a.startsWith("--"));
      const auto = rest.includes("--auto");
      if (!file) return fail("Donne un fichier brouillon :  npm run li:publish -- drafts/xxx.md");
      const text = readDraft(file);
      console.log("\n──────── À PUBLIER ────────\n");
      console.log(text);
      console.log("\n───────────────────────────\n");
      await publishPost(text, auto);
      break;
    }

    case "schedule":
      await import("./scheduler");
      break;

    default:
      console.log(
        "Commandes : login | run \"<sujet>\" | publish <fichier> [--auto] | schedule"
      );
  }
}

function fail(msg: string) {
  console.error("❌ " + msg);
  process.exitCode = 1;
}

main().catch((e) => {
  console.error("❌ " + (e instanceof Error ? e.message : String(e)));
  process.exit(1);
});
