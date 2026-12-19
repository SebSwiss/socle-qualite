// Vérifie que le bloc « Règles communes » d'un CLAUDE.md est identique au résumé de regles-communes.md.
// Usage : node controles/regles-communes.mjs [--reference regles-communes.md] [--cible CLAUDE.md] [--signalement]
// Sortie 1 si le bloc manque ou diverge (sauf --signalement). Aucun appel réseau, aucun appel IA.
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEBUT = '<!-- regles-communes:debut -->';
export const FIN = '<!-- regles-communes:fin -->';

// Fins de ligne et espaces de fin de ligne ignorés ; tout le reste compte.
const normaliser = (t) => t.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').trim();

export function extraire(texte) {
  const d = texte.indexOf(DEBUT);
  const f = texte.indexOf(FIN);
  if (d < 0 || f < 0 || f < d) return null;
  if (texte.indexOf(DEBUT, d + 1) >= 0) return null; // un seul bloc permis
  return normaliser(texte.slice(d, f + FIN.length));
}

export function comparer(reference, cible) {
  const r = extraire(reference);
  if (r === null) return { ok: false, raison: 'Bloc introuvable dans la référence.' };
  const c = extraire(cible);
  if (c === null) return { ok: false, raison: `Bloc introuvable dans la cible (marqueurs ${DEBUT} et ${FIN}, une seule fois).` };
  if (r === c) return { ok: true };
  const lr = r.split('\n');
  const lc = c.split('\n');
  for (let i = 0; i < Math.max(lr.length, lc.length); i++) {
    if (lr[i] !== lc[i]) {
      return { ok: false, raison: `Première différence ligne ${i + 1} du bloc.`, attendu: lr[i] ?? '(rien)', trouve: lc[i] ?? '(rien)' };
    }
  }
  return { ok: false, raison: 'Blocs différents.' };
}

function main() {
  const args = process.argv.slice(2);
  const val = (nom, defaut) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : defaut; };
  const ici = dirname(fileURLToPath(import.meta.url));
  const refChemin = val('--reference', join(ici, '..', 'regles-communes.md'));
  const cibleChemin = val('--cible', 'CLAUDE.md');
  const signalement = args.includes('--signalement');

  if (!existsSync(cibleChemin)) {
    console.log(`::error::${cibleChemin} introuvable.`);
    process.exit(signalement ? 0 : 1);
  }
  const res = comparer(readFileSync(refChemin, 'utf8'), readFileSync(cibleChemin, 'utf8'));
  const lignes = res.ok
    ? ['Règles communes : bloc identique à socle-qualite.']
    : [
        `Règles communes : ${res.raison}`,
        ...(res.attendu !== undefined ? [`  attendu : ${res.attendu}`, `  trouvé  : ${res.trouve}`] : []),
        'Correction : recopier le bloc entre marqueurs de SebSwiss/socle-qualite/regles-communes.md dans CLAUDE.md, sans le modifier.',
      ];
  lignes.forEach((l, i) => console.log(i === 0 && !res.ok ? `::${signalement ? 'warning' : 'error'} file=${cibleChemin}::${l}` : l));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Règles communes\n\n${lignes.join('\n\n')}\n`);
  process.exit(res.ok || signalement ? 0 : 1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
