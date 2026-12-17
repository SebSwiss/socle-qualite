// Règles d'interface communes aux sites de SebSwiss.
// Utilisées par le contrôle du code (statique.mjs) et par le contrôle dans le navigateur (navigateur.mjs).

export const CADRATIN = /\u2014|&mdash;|&#8212;|&#x2014;|\\u2014/i;

// Une ligne qui CHERCHE ou RETIRE le tiret cadratin n'en affiche pas : on ne la signale pas.
export const CADRATIN_LEGITIME =
  /replace(All)?\(|\.test\(|includes\(|match(All)?\(|re\.(search|sub|findall)|['"]\u2014['"]\s+(not\s+)?in\b|assert|\[[^\]]*(\u2014|\\u2014)[^\]]*\]|qualite-ignore/;

// Dates : format suisse jj.mm.aaaa attendu à l'affichage.
export const DATE_BARRE = /\b(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])\/(19|20)\d{2}\b/;
export const DATE_ISO_TEXTE = /\b20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/;
// Locale qui donne jj/mm/aaaa et 1 000 (fr, fr-FR) ou qui dépend du navigateur (aucune locale).
export const LOCALE = /\.toLocale(Date|Time)?String\(\s*(\)|['"`](fr|fr-FR)['"`])|(DateTimeFormat|NumberFormat)\(\s*['"`](fr|fr-FR)['"`]/;

// Ligne de commentaire : elle n'est pas affichée.
export const COMMENTAIRE = /^\s*(\/\/|#|\*|\/\*|<!--)/;

export const CIBLE_MIN = 44;

export const EXTENSIONS = /\.(html?|js|mjs|cjs|jsx|ts|tsx|vue|svelte|php|py|json|md|njk|liquid|twig)$/i;

// Dossiers et fichiers jamais contrôlés : tiers, générés, tests, documentation interne.
export const EXCLUS = [
  /(^|\/)(\.git|node_modules|vendor|_lib|dist|build|coverage|\.github)\//,
  /(^|\/)(tests?|__tests__|docs|methodo|veille|audit)\//,
  /(^|\/)(outils|tools)\//,
  /\.min\.(js|css)$/,
  /(^|\/)(package-lock\.json|CLAUDE\.md|AGENTS\.md|README\.md|CHANGELOG\.md)$/,
];

// Pages en anglais : le format jj/mm/aaaa y reste admis.
export const PAGE_ANGLAISE = /(^|\/)en(\/|\.)/;
