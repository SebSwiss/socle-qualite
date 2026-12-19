# socle-qualite

Contrôles d'interface et règles de travail communs aux 7 sites de SebSwiss (c-exec, tilka, vivreaberne, cordea, picmi, dashly, dashroom).
Dépôt public : il ne contient que des règles génériques, aucun secret ni code métier.

## Les règles

| Règle | Code (à chaque PR) | Navigateur (à la main) |
|---|---|---|
| Pas de tiret cadratin | oui | oui |
| Dates en jj.mm.aaaa (pas de jj/mm/aaaa, pas d'AAAA-MM-JJ affiché) | oui | oui |
| Locale `fr-CH` (pas `fr`, `fr-FR` ni locale du navigateur) | oui | non |
| Milliers 1'000 (pas 1 000 : `fr-CH` seul donne une espace fine dans Chrome) | non | oui |
| Pas de débordement horizontal ni de texte qui sort de son bouton | non | oui |
| Cibles tactiles d'au moins 44 × 44 px (téléphone) | non | oui |
| Bloc « Règles communes » de `CLAUDE.md` identique à `regles-communes.md` | oui | non |
| E-mails : aucun appel Brevo dans un workflow ; plafond journalier présent si le code envoie des e-mails (`controles/emails.mjs`) | oui | non |

Les règles d'interface sont dans `controles/regles.mjs`. Une ligne qui cherche ou retire le tiret (`replace`, `.test`, `includes`, `assert`…) n'est pas signalée. Exception ponctuelle : `qualite-ignore` en fin de ligne.
Exclus d'office : dépendances, fichiers générés ou minifiés, `tests/`, `docs/`, `outils/`, `tools/`, `methodo/`, `veille/`, `audit/`, `.github/`, README et CLAUDE.md.

## 1. Contrôle du code (chaque PR, quelques secondes)

Une étape dans le job `secrets` du workflow « Garde-fous » de chaque dépôt (pas de job en plus, donc pas de minute en plus) :

```yaml
      - name: Interface (socle-qualite)
        if: ${{ !cancelled() }}
        uses: SebSwiss/socle-qualite/statique@main
```

- Ne regarde que les lignes **ajoutées** par la PR : rien d'hérité ne bloque.
- Mode **signalement** : avertissements sur les lignes de la PR et tableau dans le résumé du run. Pour bloquer : `with: { bloquant: "true" }`.
- Lancement manuel du workflow (Run workflow) : contrôle de tout le dépôt.

En local, depuis la racine d'un dépôt :

```sh
node ../socle-qualite/controles/statique.mjs            # lignes ajoutées depuis origin/main
node ../socle-qualite/controles/statique.mjs --complet  # tout le dépôt
```

## 2. Contrôle dans le navigateur (à la main)

Actions > « Interface dans le navigateur » > Run workflow, sur un site ou tous. Il visite les pages publiques en ligne (sitemap, ou liste dans `sites.json`) sur téléphone (390 px, tactile) et ordinateur (1280 px), en lecture seule. Les défauts répétés (en-tête, pied de page) sont regroupés sur une seule ligne.

En local (Playwright requis : `npm ci`) :

```sh
node controles/navigateur.mjs --site c-exec
node controles/navigateur.mjs http://127.0.0.1:8080 --pages /,/offres
node controles/navigateur.mjs --site c-exec --moteur webkit   # moteur de Safari (npx playwright install webkit)
```

Phase 2 : les écrans connectés des apps (Picmi, Cordea, Dashly, Dashroom) ont besoin d'un serveur local et d'un parcours propre à chaque app (modèle : `tools/revue-ux.js` de Dashly).

## 3. Règles communes (chaque PR, une seconde)

`regles-communes.md` est la seule référence des règles de travail communes aux 7 dépôts. Son résumé, entre les marqueurs `<!-- regles-communes:debut -->` et `<!-- regles-communes:fin -->`, est recopié à l'identique dans le `CLAUDE.md` de chaque dépôt. Une étape du job `secrets` des garde-fous vérifie qu'il n'a pas divergé (bloquant par défaut ; `with: { bloquant: "false" }` pour un simple signalement) :

```yaml
      - name: Règles communes (socle-qualite)
        if: ${{ !cancelled() }}
        uses: SebSwiss/socle-qualite/regles@main
```

Changer une règle : modifier `regles-communes.md` ici, puis recopier le bloc dans les 7 `CLAUDE.md`. En local, depuis la racine d'un dépôt : `node ../socle-qualite/controles/regles-communes.mjs`.

## Ajouter une règle

1. La règle dans `controles/regles.mjs` (et dans `controles()` de `navigateur.mjs` si elle se voit à l'écran).
2. Un cas qui doit être signalé et un qui ne doit pas l'être dans `test/statique.test.mjs`.
3. `npm test`.
