import Anthropic from "@anthropic-ai/sdk";
import { env, Profile } from "./config";
import type { ResearchBrief } from "./research";

/**
 * Rédige un post LinkedIn DANS LA VOIX de l'utilisateur, à partir de :
 *  - son profil (histoire perso, arguments, style, exemples)
 *  - un brief de recherche (angles réels et frais)
 */
export async function writePost(
  profile: Profile,
  brief: ResearchBrief
): Promise<string> {
  if (!env.anthropicKey) {
    throw new Error(
      "ANTHROPIC_API_KEY manquante. Ajoute-la dans .env.local ou en variable d'environnement."
    );
  }

  const client = new Anthropic({ apiKey: env.anthropicKey });

  const system = `Tu es le ghostwriter LinkedIn de ${profile.identite.prenom}.
Ta mission : écrire UN post qui sonne EXACTEMENT comme ${profile.identite.prenom},
comme s'il/elle l'avait écrit lui/elle-même. Un humain, jamais un robot.

RÈGLES ABSOLUES :
- Écris à la première personne, ${profile.style.personne}.
- Langue : ${profile.identite.langue === "fr" ? "français" : "anglais"}.
- Ancre le post dans SON histoire personnelle et SES arguments (fournis ci-dessous).
  Une anecdote/insight concret > une généralité.
- La recherche sert d'inspiration d'angle et d'actualité, PAS de copier-coller.
  Ne cite jamais de source, ne fais jamais "selon un article...".
- Ton : ${profile.style.ton}.
- Hook : ${profile.style.hook}
- Structure : ${profile.style.structure_preferee}
- Longueur : ${profile.style.longueur_cible_mots[0]}–${profile.style.longueur_cible_mots[1]} mots.
- Emojis : ${profile.style.emojis}. Hashtags : ${profile.style.hashtags}.
- CTA : ${profile.style.cta}
- À ÉVITER absolument : ${profile.style.a_eviter.join("; ")}.

FORMAT DE SORTIE :
- Renvoie UNIQUEMENT le texte final du post, prêt à publier.
- Pas de titre, pas de préambule, pas de guillemets englobants, pas d'explication.
- Sauts de ligne réels entre les idées (LinkedIn valorise l'aération).`;

  const exemples =
    profile.exemples_de_posts && profile.exemples_de_posts.length
      ? profile.exemples_de_posts
          .map((p, i) => `--- Exemple ${i + 1} (référence de VOIX) ---\n${p}`)
          .join("\n\n")
      : "(Aucun exemple fourni — appuie-toi sur le style décrit.)";

  const user = `SUJET DU POST : ${brief.sujet}

════════ SON HISTOIRE PERSONNELLE ════════
${profile.histoire_personnelle.map((h) => `- ${h}`).join("\n")}

════════ SES ARGUMENTS / CONVICTIONS ════════
${profile.arguments_cles.map((a) => `- ${a}`).join("\n")}

════════ AUDIENCE CIBLE ════════
${profile.audience_cible}

════════ EXEMPLES DE SA VOIX ════════
${exemples}

════════ RECHERCHE FRAÎCHE (inspiration d'angle uniquement) ════════
${brief.texte}

Écris maintenant le post. Un seul post. Sa voix, pas la tienne.`;

  const res = await client.messages.create({
    model: env.model,
    max_tokens: 1500,
    system,
    messages: [{ role: "user", content: user }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  // Nettoie d'éventuels guillemets englobants
  return text.replace(/^["'«»]+|["'«»]+$/g, "").trim();
}
