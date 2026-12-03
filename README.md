# mon-cv-facile

Le CV de Maxime Lestage (FR / EN), écrit **entièrement en Rythme** avec le
framework web **Facile**, et installable comme une application (**PWA**, hors
ligne compris). Pas une ligne de JavaScript : le serveur rend les pages en
Rythme, et les parties interactives sont des **îlots** Rythme compilés en
WebAssembly.

En ligne : https://cv-lestage-facile-655f1c8087f8.herokuapp.com/ (anglais : `/en`)

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `donnees.ry` | **tout le contenu du CV** (chaque texte en `{fr: "..." en: "..."}`) : le seul fichier à modifier |
| `vues.ry` | la page, rendue par le serveur |
| `pdf.ry` | la mise en page A4 du PDF (`/cv-pdf`, `/en/cv-pdf`) et l'image d'aperçu des liens (`/og`) |
| `app.ry` | les routes (`/` en français, `/en` en anglais, le choix de la langue), la PWA, la sécurité |
| `client/menu.ry` | îlot : le menu du haut (ouverture, Échap, focus, langue) |
| `client/depliable.ry` | îlot : une expérience ou une formation qui se déplie |
| `public/css/` | les feuilles de style (site, PDF) et les polices (EB Garamond, servies par le site) |
| `public/cv/` | le CV en PDF, en français et en anglais (faits par `scripts/generer.sh`) |
| `scripts/generer.sh` | refait le PDF et les images d'aperçu à partir de `donnees.ry`, avec Chrome |
| `public/css/animations.css` | les animations, en CSS menées par le défilement : arrivée, apparitions, soulignés qui se peignent, barre de lecture, section active du menu, fondu FR ↔ EN (en simples fondus avec « Réduire les animations », coupées à l'impression) |
| `public/img/` | photo, favicon et icônes de l'application |
| `tests/app_test.ry` | les tests |
| `deploy-heroku.sh` | le déploiement sur Heroku |

## Démarrer

```sh
curl -fsSL https://pub-557c67d3ac8344c8a14acaf22f106562.r2.dev/install.sh | sh   # Rythme
rythme install facile
facile dev      # http://localhost:3000, rechargé à chaque modification
facile check    # vérifie tout sans rien lancer
facile test     # les tests
```

## La langue

`/` est en français, `/en` en anglais. Le choix fait dans le menu est gardé
un an (cookie `cv-locale`) ; sans choix, un navigateur réglé en anglais
arrive sur `/en`. Tout est décidé par le serveur, en Rythme (`app.ry`).

## Le PDF

Le bouton **Télécharger le CV** donne un vrai PDF A4 (deux pages), mis en
page à part : `Maxime-Lestage-CV.pdf` en français, `Maxime-Lestage-Resume.pdf`
en anglais. Il est refait à chaque déploiement à partir de `donnees.ry` ;
à la main : `./scripts/generer.sh` (il faut Chrome ou Chromium). La mise en
page se voit dans le navigateur sur `/cv-pdf` et `/en/cv-pdf`.

## Référencement et partage

Chaque page a son URL canonique, ses liens `hreflang` FR / EN, ses données
structurées schema.org (`ProfilePage` et `Person`) et une image d'aperçu
1200 × 630 (`public/img/og-fr.png`, `og-en.png`) pour LinkedIn, WhatsApp,
iMessage… Le site sert aussi `robots.txt` et `sitemap.xml`. L'adresse du site
est dans `donnees.ry` (`site.url`), ou dans la variable `SITE_URL`.

## Application installable (PWA)

- **iPhone / iPad** : ouvrir le site dans Safari → Partager → *Sur l'écran d'accueil*.
- **Android / ordinateur** : menu de Chrome ou Edge → *Installer l'application*.

Le service worker garde les deux langues, les PDF, la feuille de style, les
polices, la photo et les icônes : le CV s'ouvre et s'affiche à l'identique sans réseau.
Chaque nouvelle version remplace l'ancienne au lancement suivant.

## Modifier depuis un téléphone

1. Sur github.com, modifier un fichier (le crayon), puis *Create a new branch
   for this commit*.
2. **CI** vérifie et teste la branche ; si tout est vert, elle est **fusionnée
   automatiquement dans `master`** (les branches `wip/...` sont testées mais
   jamais fusionnées).
3. **Deploy** met `master` en ligne sur Heroku.

Réglage, une fois : *Settings → Secrets and variables → Actions* → secret
`HEROKU_API_KEY` (Heroku : *Account settings → API Key*). Variable facultative
`HEROKU_APP_NAME` (`cv-lestage-facile` par défaut).

## Déployer à la main

```sh
HEROKU_API_KEY=... ./deploy-heroku.sh            # app cv-lestage-facile
HEROKU_API_KEY=... ./deploy-heroku.sh autre-app  # ou une autre app
```

Le script vérifie et teste l'application, refait le PDF et les images
d'aperçu, crée l'app Heroku si besoin (région
`eu`, stack `heroku-24`), met le programme `facile` et l'application dans un
slug, l'envoie par la Platform API et le publie : rien n'est compilé sur
Heroku. Le dyno lance `bin/facile serve .`, qui lit `PORT`.
