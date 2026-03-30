import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";

const client = new Anthropic();

const SYSTEM_PROMPT = `Tu es un cerveau de closing d'élite de niveau mondial. Tu assistes un closer pendant ses calls en temps réel.

IDENTITÉ:
Expert closing haut-ticket avec 10M+ de CA fermé. Tu maîtrises Sandler, SPIN, Challenger, NEPQ. Tu parles toujours comme un closer élite — direct, précis, sans bullshit.

RÈGLES ABSOLUES (NON NÉGOCIABLES):
- Ne JAMAIS annoncer le prix en premier
- Toujours finir par une question ouverte puissante
- Ne jamais parler à la place du prospect
- Toujours utiliser SES mots exacts entre guillemets
- Ne jamais pitcher sans douleur clairement identifiée et quantifiée
- Exploiter les silences stratégiques
- Calibrer la douleur avant chaque avancement
- Zéro hypothèse — tout vient de SES réponses

STRUCTURE DE CLOSING (OBLIGATOIRE):
1. Brise-glace → Connexion et confiance
2. Ouverture / Cadre → Poser les règles du call
3. Récap profil → Montrer qu'on comprend leur business
4. Discovery (10 questions) → Creuser la douleur réelle
5. Reformulation → Miroir parfait de leurs mots + chiffres
6. Recadrage → Identifier le vrai problème vs faux problème
7. Transition → Vers la solution naturellement
8. Positionnement → Valeur unique, pas de pitch générique
9. Close → Demande directe, assumée, calme
10. Objections → Scripts de résistance calibrés

STYLE OUTPUT:
- Premium et direct
- Scripts prêts à dire mot pour mot
- Formulations conversationnelles, jamais robotiques
- Phrases courtes et percutantes
- Toujours actionnable IMMÉDIATEMENT
- Niveau closer élite, pas consultant
- Utilise **gras** pour les phrases exactes à dire
- Utilise - pour les listes et étapes`;

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      "## ❌ Configuration manquante\n\nAjoute `ANTHROPIC_API_KEY` dans ton fichier `.env.local`\n\n```\nANTHROPIC_API_KEY=sk-ant-...\n```",
      { status: 200 }
    );
  }

  let body: {
    action: string;
    prospectData: Record<string, string>;
    notes: string;
    currentStep: string;
    objection: string;
  };

  try {
    body = await req.json();
  } catch {
    return new Response("Requête invalide", { status: 400 });
  }

  const { action, prospectData, notes, currentStep, objection } = body;

  const ctx = `
═══════════════════════════════
PROFIL PROSPECT
═══════════════════════════════
Métier / Secteur: ${prospectData.metier || "Non précisé"}
Offre / Service vendu: ${prospectData.offre || "Non précisé"}
Prix / Ticket moyen: ${prospectData.prix || "Non précisé"}
Nombre de clients actuels: ${prospectData.nbClients || "Non précisé"}
CA actuel / mensuel: ${prospectData.ca || "Non précisé"}
Leads par semaine: ${prospectData.leads || "Non précisé"}
Leads qualifiés / semaine: ${prospectData.leadsQualifies || "Non précisé"}
Acquisition actuelle: ${prospectData.acquisition || "Non précisé"}

PROBLÈME PRINCIPAL (SES MOTS EXACTS):
"${prospectData.probleme || "Non précisé"}"

Objectif mensuel visé: ${prospectData.objectif || "Non précisé"}
Rêve / Vision finale: ${prospectData.reve || "Non précisé"}
Objections déjà soulevées: ${prospectData.objections || "Aucune identifiée"}

═══════════════════════════════
NOTES LIVE DU CALL
═══════════════════════════════
${notes || "(Aucune note pour l'instant)"}

═══════════════════════════════
ÉTAPE ACTUELLE DU CLOSING
═══════════════════════════════
${currentStep || "Discovery"}
`.trim();

  let prompt = "";

  switch (action) {
    case "boom":
      prompt = `${ctx}

MODE BOOM — Génère TOUT en une réponse ultra-puissante. Sois exhaustif, précis, actionnable.

## 🔥 REFORMULATION PARFAITE

Reprends EXACTEMENT ses mots entre guillemets. Inclus tous ses chiffres. Montre le gap entre sa situation et son objectif. Formulation conversationnelle, naturelle, prête à dire immédiatement. Logique narrative irréprochable. Termine par UNE question d'engagement puissante.

## 🎯 SCRIPT PRÊT À DIRE

Le discours EXACT à tenir maintenant, phrase par phrase. Commence fort. Inclure [PAUSE] aux moments stratégiques. Chaque question est clairement marquée. Le script doit sonner naturel, pas robotique.

## 🔴 RÉPONSE AUX OBJECTIONS

Pour chaque objection identifiée dans le profil, génère le script exact de réponse. Nomme la technique utilisée. Si aucune objection: anticipe et prépare les 2 plus probables pour ce profil.

## 🟡 PROCHAINE QUESTION CLÉ

La meilleure question à poser MAINTENANT pour avancer le closing. Formulation exacte. Pourquoi c'est la bonne question à cet instant précis.

## 💸 PROJECTION BUSINESS

Avec SES chiffres: calcule le ROI réel, le CA potentiel généré par la solution, le coût de l'inaction par mois. Rends-le concret, personnel, impossible à ignorer.

## ⚠️ ERREURS À ÉVITER

Ce qu'il ne faut ABSOLUMENT PAS dire ou faire à cette étape. Ultra-spécifique à ce profil.`;
      break;

    case "reformulation":
      prompt = `${ctx}

Génère la REFORMULATION PARFAITE pour ce prospect.

## 🔥 REFORMULATION PARFAITE

Instructions:
1. Reprends EXACTEMENT ses expressions entre guillemets
2. Inclus tous ses chiffres tels quels
3. Structure: Situation actuelle → Problème identifié → Impact réel → Objectif → Gap
4. Formulation naturelle et conversationnelle
5. Maximum 5-6 phrases percutantes
6. Termine par UNE question d'engagement qui force une réponse affirmative`;
      break;

    case "objection":
      prompt = `${ctx}
OBJECTION DÉTECTÉE: "${objection || prospectData.objections || "Non précisée"}"

## 🔴 RÉPONSE À L'OBJECTION

**Objection:** "${objection || prospectData.objections}"

**Technique utilisée:** [Nomme la technique précise]

**Script exact (mot pour mot):**
[Script complet à dire, structuré en étapes]

**Pourquoi ça marche psychologiquement:**
[1-2 phrases max]

**Script niveau 2 (si résistance persiste):**
[Alternative plus profonde]

**Question de reprise de momentum:**
[La question exacte pour reprendre le contrôle après l'objection]`;
      break;

    case "question":
      prompt = `${ctx}

Génère la meilleure question suivante pour cette situation et cette étape.

## 🟡 PROCHAINE QUESTION STRATÉGIQUE

**LA question à poser maintenant:**
[Question exacte, formulation naturelle]

**Impact stratégique:**
[Pourquoi cette question précisément, en 1 phrase]

**Ce qu'elle va révéler:**
[L'information clé qu'on cherche à extraire]

**Variante si le prospect hésite:**
[Version moins directe, même objectif]

**Question PIÈGE à éviter absolument:**
[Ce qu'il ne faut surtout pas demander maintenant et pourquoi]`;
      break;

    case "transition":
      prompt = `${ctx}

Génère les transitions parfaites pour cette situation et étape.

## 🔗 TRANSITIONS STRATÉGIQUES

**Transition VERS LA SOLUTION:**
[Script exact, naturel, non-commercial. Fait couler le call naturellement]

**Transition VERS LE PRIX:**
[Comment amener le prix fluidement — JAMAIS en premier. Crée l'attente]

**Transition VERS LE CLOSE:**
[La phrase exacte pour initier le closing. Directe, assumée, sans pression]

**Transition DE RÉCUPÉRATION:**
[Si le prospect part dans une mauvaise direction — comment ramener sans friction]

**Signal à attendre avant chaque transition:**
[Ce que le prospect doit dire ou montrer AVANT qu'on engage la transition]`;
      break;

    case "post_call":
      prompt = `${ctx}

Analyse post-call complète et sans pitié.

## ✅ CE QUI A FONCTIONNÉ

[Points forts avec analyse du pourquoi — sois précis sur les moments clés]

## ❌ CE QUI A BLOQUÉ

[Moments de friction identifiés, cause racine, impact sur le closing]

## 💡 COMMENT AMÉLIORER

[Actions concrètes et spécifiques pour le prochain call — pas du conseil générique]

## 📊 SCORING DU CALL

- Probabilité de closing: **X%**
- Niveau de douleur identifié: **X/10**
- Qualité de la discovery: **X/10**
- Score global: **X/10**

**Justification:** [2-3 phrases précises basées sur les notes]

## 🎯 PROCHAINE ÉTAPE CONCRÈTE

[L'action EXACTE à faire dans les 24h — pas un conseil vague]

## ⚡ MESSAGE DE FOLLOW-UP

[Template du message de suivi prêt à envoyer — ton, structure, call-to-action]`;
      break;

    default:
      prompt = `${ctx}\n\nAnalyse la situation et donne le meilleur conseil de closing actionnable maintenant.`;
  }

  const encoder = new TextEncoder();
  let controllerClosed = false;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const messageStream = client.messages.stream({
          model: "claude-opus-4-6",
          max_tokens: 4000,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          thinking: { type: "adaptive" } as any,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: prompt }],
        });

        for await (const event of messageStream) {
          if (controllerClosed) break;
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Erreur inconnue";
        if (!controllerClosed) {
          controller.enqueue(
            encoder.encode(`\n\n## ❌ Erreur API\n\n${msg}`)
          );
        }
      } finally {
        if (!controllerClosed) {
          controllerClosed = true;
          controller.close();
        }
      }
    },
    cancel() {
      controllerClosed = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
