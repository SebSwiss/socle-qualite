// E-mails (règle de Seb du 19.12.2026, après l'alerte Brevo du jour) : vérifie dans un dépôt que
//  1. aucun workflow GitHub n'appelle l'API Brevo : une clé limitée à l'adresse IP du serveur y est toujours refusée,
//     et une clé sans limite d'adresse IP sur une machine GitHub est une clé exposée ;
//  2. si le code envoie des e-mails, un plafond journalier existe (plafond_jour en PHP, plafondJour en JavaScript).
// Usage : node controles/emails.mjs [--racine .] [--signalement]. Sortie 1 en cas d'écart (sauf --signalement).
// Aucun appel réseau, aucun appel IA.
import { readFileSync, readdirSync, statSync, existsSync, appendFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APPEL_BREVO = /api\.brevo\.com|api\.sendinblue\.com/i;
// Code qui envoie un e-mail : API transactionnelle Brevo, ou fonctions SMTP maison des dépôts.
export const ENVOI = /smtp\/email|smtpEnvoyer\s*\(|smtp_send\s*\(/;
export const PLAFOND = /plafond_jour\s*\(|plafondJour\s*\(/;
const CODE = /\.(php|js|mjs|cjs|py)$/i;
const EXCLUS = /(^|\/)(\.git|node_modules|vendor|tests?|docs|site|dist|build|coverage)(\/|$)/;

function fichiers(racine, sous = '') {
  const out = [];
  let noms = [];
  try { noms = readdirSync(join(racine, sous)); } catch { return out; }
  for (const n of noms) {
    const rel = sous ? `${sous}/${n}` : n;
    if (EXCLUS.test(rel)) continue;
    let s;
    try { s = statSync(join(racine, rel)); } catch { continue; }
    if (s.isDirectory()) out.push(...fichiers(racine, rel));
    else if (s.size < 2_000_000) out.push(rel);
  }
  return out;
}

export function controler(racine) {
  const ecarts = [];
  const wf = join(racine, '.github', 'workflows');
  if (existsSync(wf)) {
    for (const n of readdirSync(wf).filter((x) => /\.ya?ml$/.test(x))) {
      const lignes = readFileSync(join(wf, n), 'utf8').split('\n');
      lignes.forEach((l, i) => {
        if (APPEL_BREVO.test(l) && !/^\s*#/.test(l)) ecarts.push({ fichier: `.github/workflows/${n}`, ligne: i + 1, raison: 'appel à l\'API Brevo depuis GitHub Actions (passer par le serveur, ou par l\'e-mail d\'échec de GitHub)' });
      });
    }
  }
  const code = fichiers(racine).filter((f) => CODE.test(f) && !f.startsWith('.github/'));
  const envois = [], plafonds = [];
  for (const f of code) {
    const t = readFileSync(join(racine, f), 'utf8');
    if (ENVOI.test(t)) envois.push(f);
    if (PLAFOND.test(t)) plafonds.push(f);
  }
  if (envois.length && !plafonds.length) {
    ecarts.push({ fichier: envois[0], ligne: 1, raison: `le code envoie des e-mails (${envois.slice(0, 3).join(', ')}) sans plafond journalier (plafond_jour ou plafondJour)` });
  }
  return { ok: ecarts.length === 0, ecarts, envois, plafonds };
}

function main() {
  const args = process.argv.slice(2);
  const val = (nom, defaut) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : defaut; };
  const racine = val('--racine', '.');
  const signalement = args.includes('--signalement');
  const r = controler(racine);
  const lignes = r.ok
    ? [`E-mails : aucun appel Brevo depuis GitHub ; ${r.envois.length ? `plafond journalier présent (${r.plafonds.map((f) => relative('.', f)).join(', ')})` : 'aucun envoi d\'e-mail dans le code'}.`]
    : r.ecarts.map((e) => `E-mails : ${e.fichier}:${e.ligne} : ${e.raison}`);
  for (const [i, l] of lignes.entries()) {
    const e = r.ecarts[i];
    console.log(r.ok ? l : `::${signalement ? 'warning' : 'error'} file=${e.fichier},line=${e.ligne}::${l}`);
  }
  if (!r.ok) console.log('Règle : https://github.com/SebSwiss/socle-qualite/blob/main/regles-communes.md (section E-mails).');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### E-mails\n\n${lignes.join('\n\n')}\n`);
  process.exit(r.ok || signalement ? 0 : 1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
