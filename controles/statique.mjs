#!/usr/bin/env node
// Contrôle d'interface sans navigateur : tiret cadratin et formats de date dans le code affiché.
//
// Usage (depuis la racine d'un dépôt) :
//   node statique.mjs                    lignes ajoutées depuis origin/main (avant une PR)
//   node statique.mjs --base <sha>       lignes ajoutées depuis <sha>
//   node statique.mjs --complet          tout le dépôt (audit du stock)
//   options : --bloquant (code 1 si constat), --exclure <regex>
//
// Par défaut on ne regarde que le code NOUVEAU : rien d'hérité ne bloque.
import { execFileSync } from "node:child_process";
import { readFileSync, appendFileSync } from "node:fs";
import * as R from "./regles.mjs";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const complet = args.includes("--complet");
const bloquant = args.includes("--bloquant");
const exclureEnPlus = opt("--exclure") ? new RegExp(opt("--exclure")) : null;
const base = opt("--base") || "origin/main";

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const retenu = (f) => R.EXTENSIONS.test(f) && !R.EXCLUS.some((re) => re.test(f)) && !(exclureEnPlus && exclureEnPlus.test(f));

// Lignes à contrôler : [{ fichier, ligne, texte }]
function lignesAjoutees() {
  const diff = git("diff", "--unified=0", "--no-color", "--diff-filter=AM", `${base}...HEAD`);
  const out = [];
  let fichier = null, n = 0;
  for (const l of diff.split("\n")) {
    if (l.startsWith("+++ ")) { fichier = l.startsWith("+++ b/") ? l.slice(6) : null; continue; }
    const h = l.match(/^@@ -\S+ \+(\d+)/);
    if (h) { n = +h[1]; continue; }
    if (fichier && l.startsWith("+")) { if (retenu(fichier)) out.push({ fichier, ligne: n, texte: l.slice(1) }); n++; }
  }
  return out;
}
function toutesLesLignes() {
  const out = [];
  for (const fichier of git("ls-files").split("\n").filter(Boolean).filter(retenu)) {
    let t;
    try { t = readFileSync(fichier, "utf8"); } catch { continue; }
    if (t.length > 2_000_000 || t.includes("\u0000")) continue;
    t.split("\n").forEach((texte, i) => out.push({ fichier, ligne: i + 1, texte }));
  }
  return out;
}

const constats = [];
for (const { fichier, ligne, texte } of complet ? toutesLesLignes() : lignesAjoutees()) {
  if (texte.length > 5000 || R.COMMENTAIRE.test(texte)) continue; // ligne minifiée, donnée brute ou commentaire
  if (R.CADRATIN.test(texte) && !R.CADRATIN_LEGITIME.test(texte))
    constats.push({ fichier, ligne, regle: "Tiret cadratin", detail: "remplacer par une virgule, un deux-points ou une nouvelle phrase" });
  if (R.LOCALE.test(texte) && !/qualite-ignore/.test(texte))
    constats.push({ fichier, ligne, regle: "Locale", detail: "'fr-CH' attendu (dates jj.mm.aaaa), pas 'fr', 'fr-FR' ni la locale du navigateur. Pour les nombres, un formateur suisse : 'fr-CH' seul donne 1 000 dans Chrome, pas 1'000" });
  if (R.DATE_BARRE.test(texte) && !R.PAGE_ANGLAISE.test(fichier) && !/qualite-ignore|https?:\/\//.test(texte))
    constats.push({ fichier, ligne, regle: "Date", detail: `« ${texte.match(R.DATE_BARRE)[0]} » : écrire jj.mm.aaaa` });
}

// Sortie
const gha = !!process.env.GITHUB_ACTIONS;
const portee = complet ? "tout le dépôt" : `lignes ajoutées depuis ${base.slice(0, 12)}`;
if (gha) {
  for (const c of constats.slice(0, 50))
    console.log(`::${bloquant ? "error" : "warning"} file=${c.fichier},line=${c.ligne},title=${c.regle}::${c.detail}`);
}
for (const c of constats) console.log(`${c.fichier}:${c.ligne}  ${c.regle} : ${c.detail}`);
console.log(constats.length ? `\n${constats.length} constat(s) d'interface (${portee}).` : `Interface : aucun constat (${portee}).`);

if (process.env.GITHUB_STEP_SUMMARY) {
  let md = `### Interface (socle-qualite)\n\nPortée : ${portee}. Mode : ${bloquant ? "bloquant" : "signalement"}.\n\n`;
  if (!constats.length) md += "Aucun constat.\n";
  else {
    md += "| Fichier | Ligne | Règle | À faire |\n|---|---|---|---|\n";
    for (const c of constats.slice(0, 200)) md += `| \`${c.fichier}\` | ${c.ligne} | ${c.regle} | ${c.detail.replace(/\|/g, "\\|")} |\n`;
    if (constats.length > 200) md += `\n… et ${constats.length - 200} autres.\n`;
  }
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}
process.exit(bloquant && constats.length ? 1 : 0);
