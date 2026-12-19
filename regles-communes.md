# Règles communes aux dépôts de Seb

Seule référence des règles communes aux 7 dépôts : dashly.ch, dashroom.ch, cordea.ch, picmi.ch, tilka.ch, c-exec.ch, vivreaberne.ch. Dépôt public : rien de confidentiel ici (ni nom, ni détail interne, ni secret).

Le résumé ci-dessous, entre les deux marqueurs, est recopié à l'identique dans le `CLAUDE.md` de chaque dépôt. Le contrôle « regles » des garde-fous vérifie qu'il n'a pas divergé. Une règle se modifie ici seulement, puis le bloc se recopie dans les 7 dépôts. Il n'y a plus de copie du texte complet dans les dépôts (`docs/regles-communes.md` supprimé le 19.12.2026).

<!-- regles-communes:debut -->
## Règles communes aux 7 dépôts

Texte complet et daté : https://github.com/SebSwiss/socle-qualite/blob/main/regles-communes.md. Ce bloc est identique dans les 7 dépôts (contrôle « regles » des garde-fous) : il ne se modifie que dans socle-qualite.

- **Minutes Actions** (payantes, partagées) : un envoi sur main par lot, `[skip ci]` si rien à publier, tâche programmée au plus une fois par jour, tests lourds à la main, `timeout-minutes` sur chaque job, artefact seulement s'il sert à Seb (7 jours max). Aucun workflow ni tâche programmée nouveaux sans accord de Seb.
- **Secrets** : 1Password fait foi, GitHub n'en a qu'une copie. Aucun secret dans le code. Ne jamais afficher, demander ni recopier une valeur de secret.
- **E-mails** : une clé Brevo par projet, en accès restreint et limitée à l'adresse IP du serveur, jamais recopiée d'un dépôt à l'autre. Tout envoi déclenché de l'extérieur passe par un plafond journalier (pause et alerte unique). Aucun appel Brevo depuis GitHub Actions (contrôle « regles »).
- **Garde-fous** : ne jamais les désactiver ni les assouplir sans accord de Seb. Tout problème trouvé en audit devient un test ou une règle automatique.
- **Interface** : pas de tiret cadratin, dates jj.mm.aaaa, milliers 1'000, cibles de 44 px sur téléphone (contrôles de `SebSwiss/socle-qualite`).
- **Audit UI/UX** : skill `audit-ux` avec le profil d'audit du dépôt (`tools/audit/METHODE.md` ou `outils/audit/METHODE.md`). Tout retour de Seb sur un écran devient jurisprudence de la skill ou contrôle automatique.
- **Pull requests** : branche + PR vers main, contrôle rouge = on corrige. Claude fusionne si les garde-fous sont verts, sauf changement structurant (Seb décide). Exceptions : sur dashly.ch et dashroom.ch (données financières et confidentielles), Seb fusionne toujours ; Claude prépare la PR et donne son lien, et rien n'est envoyé directement sur main, ni par Claude ni par un robot.
- **Dossier d'audit** `docs/dossier-audit.md` : à jour dans le même lot que tout changement d'offre, de fonction, de données, de sous-traitant, de sécurité ou d'exploitation ; ligne datée au journal ; faits vérifiés seulement ; privé, jamais publié. Le PDF compilé sur le Mac de Seb n'est refait que sur sa demande.
- **Docs de pilotage** : mêmes noms dans les 7 dépôts, une seule version de chacun (ni copie dans le projet Claude, ni artifact) : `docs/etat-du-projet.md`, `docs/a-decider.md`, `docs/decisions.md`, `docs/roadmap.md`.
- **État du projet** : titres « Où on en est », « Prochaine action » (Claude, puis Seb), « Bloquants », « À décider par Seb », « Quick wins » (⚡ moins d'une heure, 👤 action de Seb de quelques minutes) ; une page maximum, date dans le titre ; mis à jour dans le lot qui change l'état. Jamais de nom réel de client, de contact, d'identifiant ni de secret.
- **Mémoire des projets Claude** : décisions durables seulement, jamais d'état d'avancement (il vit dans le dépôt).
<!-- regles-communes:fin -->

## Minutes GitHub Actions (règle du 09.12.2026)

Le quota GitHub Actions est payant et partagé entre tous les projets de Seb (dépôts privés).
- Un seul envoi sur main par lot terminé, pas un par petite correction. Un commit qui ne doit rien mettre en ligne porte `[skip ci]` dans son message.
- Aucune tâche programmée plus fréquente qu'une fois par jour sur GitHub. Ce qui doit tourner souvent passe par le planificateur de tâches Infomaniak (15 min minimum) ou par l'app elle-même.
- Les tâches quotidiennes d'un dépôt sont regroupées en une seule tournée, avec une seule mise en ligne à la fin.
- Les tests lourds (Playwright, visites, revues UX) se lancent à la main, jamais automatiquement après une mise en ligne.
- Chaque job a un `timeout-minutes`, chaque mise en ligne un filtre `paths`. Les jobs qui ne font que du `curl` tournent sur `ubuntu-slim`.
- Ne pas ajouter de workflow ni de tâche programmée sans en parler à Seb.
- Stockage Actions (12.12.2026 : les 0,5 Go inclus ont été atteints) : un artefact seulement s'il sert à Seb, gardé 7 jours au plus (`retention-days`), jamais à chaque passage d'un robot. Le cache npm reste permis (non compté dans ce stockage).

## Dossier de référence pour audit (règle du 10.12.2026)

`docs/dossier-audit.md` décrit l'offre, l'application, les données et la sécurité, pour un audit externe.
- À mettre à jour dans le même lot que tout changement d'offre, de fonction, de données traitées, de sous-traitant, de sécurité ou d'exploitation.
- Une ligne datée dans son journal des mises à jour à chaque modification.
- Des faits vérifiés dans le code ou sur le serveur, jamais des intentions présentées comme faites.
- Ce fichier est privé : il ne doit jamais être publié sur le site.
- Le PDF compilé et daté, rangé sur le Mac de Seb, n'est refait que sur sa demande (17.12.2026).

## Secrets (règle de Seb du 11.12.2026)

- **1Password est la référence, GitHub n'en a qu'une copie.** Tout secret (mot de passe, clé d'API, clé de chiffrement, mot de passe des sauvegardes) est d'abord enregistré dans 1Password, coffre du projet, puis copié dans les secrets GitHub. Un secret GitHub ne se relit pas : ce n'est jamais une sauvegarde.
- Les clés de chiffrement et le mot de passe des sauvegardes ont en plus une copie papier au coffre.
- Exception : une clé de déploiement SSH n'a pas besoin d'être gardée (elle ne protège aucune donnée) ; perdue, on en crée une nouvelle.
- Ne jamais afficher, demander ni recopier la valeur d'un secret dans une conversation, un fichier du dépôt ou un journal.

## E-mails (règle de Seb du 19.12.2026)

Origine : le 19.12.2026, une alerte Brevo signale un appel depuis une adresse IP inconnue. C'était le job de sauvegarde d'un dépôt qui appelait Brevo depuis GitHub avec la clé d'un autre projet. Rien de compromis, mais une clé partagée et une alerte qui ne pouvait jamais partir.
- **Une clé Brevo par projet**, nommée comme le projet, enregistrée dans 1Password (coffre du projet) puis copiée dans le secret GitHub du seul dépôt concerné. Jamais la même valeur dans deux dépôts.
- **Accès restreint** : seulement les ressources que le code appelle (en général « Emails transactionnels » ; « contact » ou « Webhooks » si le code les utilise). Pas d'accès complet. Limite aux adresses IP du serveur.
- **Plafond journalier** sur tout e-mail déclenché de l'extérieur (formulaire, code ou lien de connexion, liste d'attente) : 50 par jour par défaut, compteur commun (`plafond_jour` en PHP, `plafondJour` en JavaScript). Au-delà : plus d'envoi jusqu'à minuit, une seule alerte au propriétaire, la demande reste enregistrée si elle l'est d'habitude. Jamais de plafond sur un e-mail de sécurité attendu par un tiers (alerte du filet de Cordea, par exemple) : le plafond s'applique à la création, pas à l'alerte.
- **Pas d'appel Brevo depuis GitHub Actions** : la machine GitHub n'a pas l'adresse IP du serveur. Une alerte d'échec de job passe par l'e-mail d'échec de GitHub (réglage des notifications du compte) ou par le serveur.
- Contrôle automatique (action `regles` des garde-fous) : appel Brevo dans un workflow, ou code qui envoie des e-mails sans plafond, et la PR échoue (`controles/emails.mjs`).

## Interface (règles de Seb, contrôlées par ce dépôt)

- Pas de tiret cadratin, dates en jj.mm.aaaa, locale `fr-CH`, milliers 1'000, pas de débordement horizontal, cibles tactiles d'au moins 44 × 44 px sur téléphone.
- Détail des contrôles et de leurs exceptions : `README.md` de ce dépôt.

## Audit UI/UX (règle de Seb du 12.12.2026)

- Tout audit UI/UX, revue d'écrans ou de textes suit la **skill `audit-ux`** (méthode unique pour tous les sites) avec le profil du dépôt : `tools/audit/METHODE.md` ou `outils/audit/METHODE.md`.
- Le sens et l'utilité se jugent en lisant le texte de chaque écran à voix haute (quatre questions : ordre, nécessité, clarté, regroupement), pas seulement sur les captures. Le rapport contient le tableau des quatre questions, écran par écran.
- Tout retour de Seb sur un texte ou un écran s'ajoute à la jurisprudence de la skill et, si possible, devient un contrôle automatique commun.

## Garde-fous (17.12.2026)

- Le workflow « Garde-fous » bloque secrets, failles et dépendances vulnérables : ne jamais le désactiver ni l'assouplir sans accord explicite de Seb.
- Il vérifie aussi que le bloc « Règles communes » du `CLAUDE.md` est identique au résumé de ce fichier, et la règle « E-mails » (action `regles`, 19.12.2026).
- Aucun secret dans le code : clés et mots de passe uniquement dans les secrets GitHub ou la config du serveur.
- Tout problème trouvé en audit devient un test ou une règle automatique, pour ne jamais réauditer le même point.

## Pull requests (décision de Seb du 17.12.2026, revue le 19.12.2026)

- Toute modification passe par une branche et une pull request vers main. Contrôle rouge : on corrige, on ne contourne jamais.
- Un lot = une pull request (minutes Actions : les contrôles tournent sur la PR puis au merge).
- Qui fusionne (19.12.2026, option B) :
  - cordea.ch, picmi.ch, tilka.ch, c-exec.ch, vivreaberne.ch : Claude fusionne quand les garde-fous sont verts, sauf changement structurant (architecture, offre, prix, données, sécurité, périmètre d'un module), que Seb décide. Les robots et tâches planifiées prévus pour envoyer sur main restent permis.
  - dashly.ch et dashroom.ch (données financières et confidentielles) : Seb fusionne toujours, quand les garde-fous sont verts. Claude prépare la PR et donne son lien. Aucun envoi direct sur main, ni par Claude ni par un robot ou une tâche planifiée (une tâche ouvre une PR).

## Docs de pilotage (décision de Seb du 19.12.2026)

Mêmes noms dans les 7 dépôts, pour qu'un projet de pilotage les lise tous de la même façon. Une seule version de chacun : ni copie dans le projet Claude, ni artifact en parallèle.

| Fichier | Contenu |
| --- | --- |
| `docs/etat-du-projet.md` | Où on en est, à lire en premier (voir la section suivante) |
| `docs/a-decider.md` | Choix qui attendent Seb : options et recommandation |
| `docs/decisions.md` | Décisions prises, datées (historique) |
| `docs/roadmap.md` | Phases, critères de passage, liste d'attente |

Un fichier sans contenu reste court (« Rien pour l'instant. ») plutôt que de manquer. Un changement limité à `docs/` ne déclenche aucune mise en ligne.

## État du projet (décision de Seb du 19.12.2026)

- Seule version de l'état : `docs/etat-du-projet.md`, lu au début de chaque session, mis à jour dans le lot qui change l'état (en remplaçant ce qui est dépassé plutôt qu'en ajoutant).
- Date de mise à jour dans le titre. Une page maximum, une info par ligne.
- Titres, exactement dans cet ordre :
  1. Où on en est
  2. Prochaine action (Claude, puis Seb)
  3. Bloquants (avant le prochain jalon et avant le lancement)
  4. À décider par Seb (une ligne par sujet, renvoi à `docs/a-decider.md`)
  5. Quick wins (⚡ moins d'une heure, 👤 action de Seb de quelques minutes)
- Ce qui ne rentre pas part dans `docs/decisions.md`, `docs/roadmap.md` ou `docs/dossier-audit.md` : rien de perdu, rien en double.
- Jamais de nom réel de client, de contact, d'identifiant de compte ni de secret.

## Mémoire des projets Claude (décision de Seb du 19.12.2026)

- La mémoire d'un projet Claude garde les décisions durables et les préférences de travail, jamais l'état d'avancement : il vit dans le dépôt et se périmerait dans la mémoire.
