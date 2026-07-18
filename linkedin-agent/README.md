# LinkedIn Agent 🤖✍️

Pipeline qui, à partir d'un **sujet** :

1. **cherche** sur le web (Google News) et **Reddit** des angles réels et frais ;
2. **rédige** un post LinkedIn **dans ta voix** (ton histoire perso + tes arguments + tes exemples) via Claude ;
3. **publie** sur LinkedIn via **Playwright** (le navigateur piloté), avec un comportement humain ;
4. tourne **3×/semaine — Lundi / Mercredi / Vendredi à 9h**.

---

## ⚠️ À lire avant tout (honnêteté)

- **`microsoft/playwright-cli` est archivé/déprécié.** La CLI Playwright vit dans le
  package officiel **`playwright`** (déjà installé ici). C'est ce qu'on utilise.
- **Automatiser des publications LinkedIn viole les CGU de LinkedIn.** Le risque de
  restriction/ban n'est jamais nul. Ce que ce projet fait pour le **minimiser** :
  - ta **vraie session connectée** est réutilisée (aucun mot de passe stocké, pas de
    reconnexions répétées — le facteur n°1 de détection) ;
  - **frappe et pauses aléatoires**, façon humain ;
  - **faible volume** (3/sem, c'est très safe) ;
  - **validation manuelle par défaut** : tu relis chaque post avant qu'il parte.
- **La publication et le planificateur tournent sur TA machine** (ou un VPS/Raspberry
  allumé), pas « dans le cloud » tout seul : il faut une vraie session de navigateur.
- **Recommandation forte : garde le mode validation manuelle** au moins les 2–3
  premières semaines. Active la publication auto seulement quand tu es en confiance.

---

## Installation

Déjà fait dans ce repo : `playwright`, `node-cron`, `tsx`.
Le navigateur Chromium est fourni par Playwright (`npx playwright install chromium`
si besoin sur ta machine).

### 1) Clé API (rédaction)

Crée `.env.local` à la racine du projet :

```
ANTHROPIC_API_KEY=sk-ant-...
```

### 2) Ton profil (le plus important)

```bash
cp linkedin-agent/config/profile.example.json linkedin-agent/config/profile.json
cp linkedin-agent/config/topics.example.json  linkedin-agent/config/topics.json
```

Remplis **`profile.json`** avec :

- ton **histoire personnelle** (anecdotes réelles, datées) ;
- tes **arguments/convictions** récurrents ;
- ton **style** (ton, longueur, hooks, ce que tu évites) ;
- **1 à 3 de tes vrais anciens posts** dans `exemples_de_posts` → c'est ce qui fait
  que ça sonne comme **toi** et pas comme un robot.

Et **`topics.json`** avec ta file de sujets.

### 3) Connexion LinkedIn (une seule fois)

```bash
npm run li:login
```

Une fenêtre s'ouvre → connecte-toi (identifiants + 2FA) → reviens au terminal,
appuie sur Entrée. La session est sauvegardée dans `linkedin-agent/.session/`
(ignorée par git).

---

## Utilisation

### Générer un post (recherche + rédaction, sans publier)

```bash
npm run li:run -- "pourquoi écouter vaut mieux que pitcher en closing"
```

→ crée un brouillon dans `linkedin-agent/drafts/…md` et l'affiche.

### Publier un brouillon

```bash
# Insère le post dans le composer, TU relis et cliques « Publier »
npm run li:publish -- "linkedin-agent/drafts/2026-07-18-09-00_xxx.md"

# Ou publication automatique (clique Publier tout seul)
npm run li:publish -- "linkedin-agent/drafts/xxx.md" --auto
```

### Planificateur 3×/semaine (Lun/Mer/Ven 9h)

```bash
npm run li:schedule
```

- Par défaut : **génère un brouillon** aux horaires et t'invite à le publier.
- Pour **publier automatiquement** : mets `LINKEDIN_AUTOPUBLISH=true` dans `.env.local`.
- Laisse ce process tourner (idéalement via **pm2** : `pm2 start "npm run li:schedule" --name linkedin`).
- Tester tout de suite sans attendre 9h : `RUN_NOW=true npm run li:schedule`.

---

## Réglages (`.env.local`, tous optionnels)

| Variable | Défaut | Rôle |
|---|---|---|
| `LINKEDIN_MODEL` | `claude-opus-4-8` | Modèle de rédaction |
| `LINKEDIN_TZ` | `Europe/Paris` | Fuseau du planificateur |
| `LINKEDIN_CRON` | `0 9 * * 1,3,5` | Rythme (Lun/Mer/Ven 9h) |
| `LINKEDIN_AUTOPUBLISH` | `false` | `true` = publie sans validation |
| `LINKEDIN_HEADLESS` | `false` | `true` = navigateur invisible (déconseillé) |

---

## Option cloud (confort) : GitHub Actions

`.github/workflows/linkedin-drafts.yml` génère des **brouillons** 3×/sem même PC
éteint (recherche + rédaction), uploadés en *artifact* à relire. **Il ne publie
pas** (pas de session navigateur en CI). Ajoute le secret `ANTHROPIC_API_KEY`
dans *Settings → Secrets → Actions*. La publication reste locale.

---

## Structure

```
linkedin-agent/
├── config/
│   ├── profile.example.json   # gabarit → copie en profile.json (ignoré par git)
│   └── topics.example.json    # gabarit → copie en topics.json
├── src/
│   ├── config.ts        # chargement profil + .env + réglages
│   ├── research.ts      # Google News RSS + Reddit JSON (sans clé)
│   ├── writer.ts        # rédaction dans ta voix (Claude)
│   ├── publisher.ts     # Playwright : session persistante + frappe humaine
│   ├── pipeline.ts      # topic → recherche → rédaction → brouillon
│   ├── scheduler.ts     # cron Lun/Mer/Ven 9h
│   ├── ci-draft.ts      # entrée GitHub Actions
│   └── index.ts         # CLI (login | run | publish | schedule)
└── drafts/              # posts générés (ignorés par git)
```

## Dépannage

- **« Pas connecté·e à LinkedIn »** → relance `npm run li:login`.
- **Bouton « Publier »/composer introuvable** → LinkedIn a changé son UI ou est en
  anglais ; une capture `linkedin-agent/error-*.png` est enregistrée. Les sélecteurs
  gèrent FR + EN ; ouvre-la pour ajuster si besoin.
- **Recherche vide (403)** → réseau/IP qui bloque Reddit/Google News ; le post se base
  alors sur ton profil seul. Réessaie depuis un autre réseau.
