# Portfolio BTS SIO SLAM (épreuve E5)

Site statique en **HTML5, CSS3 pur et JavaScript natif** : aucune installation, aucun framework.
Il s'ouvre en double-cliquant sur `index.html`, fonctionne hors ligne le jour de l'épreuve et se publie tel quel sur GitHub Pages.

## Arborescence

```
portfolio-e5/
├── index.html            Accueil : hero, chiffres clés, compétences, projets à la une
├── a-propos.html         Profil, frise de formation, expériences, outils, ambitions
├── projets.html          Grille filtrable par compétence + fiches détaillées (<dialog>)
├── stage.html            Stage de 1re année : missions, documents, évaluation du tuteur
├── veille.html           Veille technologique RSA : fonctionnement, actualités, fil automatique
├── e5.html               Épreuve E5 : 6 compétences, tableau de synthèse (#tableau), documentation (#documentation)
├── contact.html          Formulaire validé en JS (Formspree) + liens pro
├── mentions-legales.html Éditeur, hébergeur, données personnelles (RGPD)
├── assets/
│   ├── css/style.css     Toute la mise en forme (variables en haut du fichier)
│   ├── js/main.js        Menu mobile, menu déroulant E5, filtres, fiches, formulaire
│   ├── js/veille.js      Fil d'actualité (lit data/veille.json)
│   ├── fonts/            Police Inter hébergée sur le site (licence OFL)
│   └── img/              favicon.svg
├── data/veille.json     Articles de veille, réécrit chaque jour par GitHub Actions
├── scripts/update_veille.py  Script de mise à jour du fil (Python, sans dépendance)
├── .github/workflows/veille.yml  Tâche planifiée quotidienne
└── docs/                 consignes/ (documents des projets), tableau de synthèse, attestations
```

## Charte graphique

| Rôle | Valeur |
|---|---|
| Violet principal | `#6062FF` |
| Fond de page | `#F3F4F6` |
| Cartes | `#FFFFFF` |
| Texte titres | `#111827` |
| Lilas (encadrés) | `#EEF0FF` |
| Police | Inter, hébergée dans `assets/fonts/` (aucun appel à Google Fonts) |

Toutes les couleurs sont des variables CSS dans `:root` (début de `style.css`) : changer `--violet` recolore tout le site.

## À personnaliser

1. **Recherchez « À COMPLÉTER »** et les textes soulignés en pointillés (classe `todo`) dans les fichiers HTML.
   Une fois un texte remplacé, supprimez la balise `<span class="todo">` qui l'entoure.
2. Nom, formation, expériences, LinkedIn et GitHub sont déjà remplis. Aucune adresse email n'est affichée sur le site (choix volontaire).
   Astuce VS Code : Ctrl + Maj + H (rechercher et remplacer dans tous les fichiers).
3. Pas de photo : un cercle violet avec les initiales « YD » (classe `.monogram`). Pour ajouter une photo, remplacez `<span class="monogram">` par une balise `<img>`.
4. Les documents des projets sont dans `docs/consignes/` et ceux du stage dans `docs/stage/` (voir `docs/LISEZ-MOI.txt`).

## Formulaire de contact

- **À activer** : créez un formulaire gratuit sur formspree.io (avec l'adresse de votre choix), puis remplacez `VOTRE_ID` dans l'attribut `action` du formulaire (`contact.html`). Les messages arrivent dans votre boîte mail sans que l'adresse apparaisse sur le site.
- **Tant que ce n'est pas fait** : le formulaire affiche un message invitant le visiteur à vous contacter sur LinkedIn.
- Sécurité : validation côté client, champ piège anti-robots (`_gotcha`), case de consentement RGPD.

## Mise en ligne sur GitHub Pages

1. Le code est dans le dépôt `YobauD/PorfolioE5`.
2. Settings > Pages > Source : branche `main`, dossier `/root`.
3. L'adresse `https://yobaud.github.io/PorfolioE5/` est à reporter sur le tableau de synthèse officiel.

## Sécurité et RGPD

- **HTTPS** imposé par GitHub Pages (case « Enforce HTTPS »).
- **Politique de sécurité du contenu (CSP)** dans chaque page : scripts du site uniquement (le petit script de l'écran d'accueil est autorisé par son empreinte SHA-256), formulaire envoyé seulement à Formspree, vidéo seulement depuis youtube-nocookie.com.
- **Aucun tiers au chargement** : pas de cookie, pas de mesure d'audience, police hébergée sur le site, vidéo YouTube chargée seulement au clic.
- **Données minimales** : pas d'adresse e-mail, de téléphone ni d'adresse postale sur le site ; attestation de stage masquée.
- **Formulaire** : case de consentement, champ piège anti-robots, liens vers la page Mentions légales.
- **Fil de veille** : les titres sont insérés avec `textContent` et seuls les liens `http(s)` sont acceptés, ce qui bloque l'injection de code (XSS).

## Points techniques à expliquer à l'oral

- **Navigation accessible** : menu déroulant ouvrable à la souris, au clic et au clavier (flèches, Échap), attributs `aria-expanded` et `aria-current`.
- **Fiches projet** : élément HTML natif `<dialog>` avec `showModal()`, fermeture par Échap, par le bouton ou par clic sur le fond.
- **Filtres** : chaque carte porte un attribut `data-comp` ; le script masque celles qui ne contiennent pas la compétence choisie.
- **Responsive** : CSS Grid et Flexbox, trois points de rupture (1080, 960 et 680 px).
- **Accessibilité** : lien d'évitement, focus visible, contrastes AA, `prefers-reduced-motion` respecté.

## Veille automatique (chiffrement RSA)

- Chaque matin, la tâche **Mise à jour de la veille** (onglet Actions du dépôt) lance `scripts/update_veille.py`.
- Le script lit Google News en français et en anglais, garde les titres sur RSA et la cryptographie post-quantique, retire les doublons et les homonymes, puis réécrit `data/veille.json` (30 articles au plus).
- La page `veille.html` lit ce fichier à chaque visite : rien à modifier à la main.
- Lancer une mise à jour tout de suite : Actions > Mise à jour de la veille > Run workflow.
- Ouvert directement depuis l'ordinateur (double-clic), le navigateur bloque la lecture du JSON : le fil s'affiche une fois le site sur GitHub Pages.
