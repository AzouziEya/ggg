import fs from "node:fs";
import path from "node:path";
import { chromium, BrowserContext, Page } from "playwright";
import { env } from "./config";

/** Pause aléatoire — jamais deux actions à la même vitesse (comportement humain). */
const rand = (min: number, max: number) =>
  Math.floor(min + Math.random() * (max - min));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const humanPause = (min = 600, max = 1800) => sleep(rand(min, max));

/**
 * Ouvre un contexte persistant : la session LinkedIn (cookies + localStorage)
 * est stockée dans .session/profile et réutilisée à chaque run.
 * => Pas de mot de passe dans le code, pas de reconnexion répétée (facteur #1 de ban).
 */
export async function openContext(): Promise<BrowserContext> {
  fs.mkdirSync(env.userDataDir, { recursive: true });
  return chromium.launchPersistentContext(env.userDataDir, {
    headless: env.headless,
    viewport: { width: 1280, height: 900 },
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    args: ["--disable-blink-features=AutomationControlled"],
  });
}

async function isLoggedIn(page: Page): Promise<boolean> {
  await page.goto("https://www.linkedin.com/feed/", {
    waitUntil: "domcontentloaded",
  });
  await humanPause(1500, 3000);
  return /\/feed/.test(page.url()) && !/login|signup|authwall/.test(page.url());
}

/** Connexion manuelle, une seule fois. Laisse le navigateur ouvert le temps de te logger. */
export async function login(): Promise<void> {
  const ctx = await openContext();
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  await page.goto("https://www.linkedin.com/login", {
    waitUntil: "domcontentloaded",
  });
  console.log(
    "\n🔐 Connecte-toi manuellement dans la fenêtre (identifiants + éventuel 2FA)."
  );
  console.log("   Une fois sur ton feed, reviens ici et appuie sur Entrée.\n");
  await waitForEnter();
  const ok = await isLoggedIn(page);
  console.log(ok ? "✅ Session enregistrée." : "⚠️  Pas encore connecté·e — relance `li:login`.");
  await ctx.close();
}

async function typeHuman(page: Page, selector: string, text: string) {
  const el = page.locator(selector).first();
  await el.click();
  await humanPause(400, 900);
  // Frappe caractère par caractère, avec micro-variations et pauses aux ponctuations
  for (const ch of text) {
    await page.keyboard.type(ch, { delay: rand(18, 75) });
    if (".!?\n".includes(ch) && Math.random() < 0.6) await sleep(rand(120, 450));
  }
}

/**
 * Publie (ou prépare) un post.
 * @param auto  true = clique "Publier" automatiquement. false = remplit puis
 *              laisse la main (tu relis et cliques toi-même) — mode recommandé.
 */
export async function publishPost(
  text: string,
  auto: boolean
): Promise<{ published: boolean }> {
  const ctx = await openContext();
  const page = ctx.pages()[0] ?? (await ctx.newPage());

  try {
    if (!(await isLoggedIn(page))) {
      throw new Error(
        "Pas connecté·e à LinkedIn. Lance d'abord :  npm run li:login"
      );
    }
    await humanPause();

    // Ouvre le composer — plusieurs libellés/locales possibles
    const trigger = page
      .getByRole("button", { name: /commencer un post|créer un post|start a post/i })
      .or(page.locator("button.share-box-feed-entry__trigger"))
      .first();
    await trigger.click({ timeout: 15000 });
    await humanPause(1200, 2500);

    const editor = page.locator('div.ql-editor[contenteditable="true"]').first()
      .or(page.locator('[role="textbox"][contenteditable="true"]').first());
    await editor.waitFor({ state: "visible", timeout: 15000 });
    await typeHuman(page, 'div.ql-editor[contenteditable="true"], [role="textbox"][contenteditable="true"]', text);
    await humanPause(1500, 3500);

    if (!auto) {
      console.log(
        "\n👀 Post inséré dans le composer LinkedIn. Relis-le, ajuste si besoin,\n" +
          "   puis clique toi-même sur « Publier ». Appuie sur Entrée ici pour fermer.\n"
      );
      await waitForEnter();
      await ctx.close();
      return { published: false };
    }

    const postBtn = page
      .getByRole("button", { name: /^\s*(publier|post)\s*$/i })
      .or(page.locator("button.share-actions__primary-action"))
      .first();
    await postBtn.click({ timeout: 15000 });
    await humanPause(2500, 4500);
    console.log("✅ Post publié sur LinkedIn.");
    await ctx.close();
    return { published: true };
  } catch (err) {
    const shot = path.join(env.userDataDir, "..", `error-${Date.now()}.png`);
    try {
      await page.screenshot({ path: shot, fullPage: true });
      console.error(`🖼️  Capture d'erreur : ${shot}`);
    } catch {}
    await ctx.close();
    throw err;
  }
}

function waitForEnter(): Promise<void> {
  return new Promise((resolve) => {
    process.stdin.resume();
    process.stdin.once("data", () => {
      process.stdin.pause();
      resolve();
    });
  });
}
