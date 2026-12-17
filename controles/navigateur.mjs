#!/usr/bin/env node
// Contrôle d'interface dans un navigateur : débordement, cibles tactiles < 44 px, tiret cadratin, dates.
// Base : la fonction controles() de tools/revue-ux.js de Dashly (17.12.2026), réduite aux règles communes.
//
// Usage :
//   node navigateur.mjs <url> [--pages /,/offres/,…] [--max 40] [--sortie rapport.md] [--bloquant]
//   node navigateur.mjs --site c-exec            (adresse et pages lues dans sites.json)
//   --moteur webkit : même contrôle avec WebKit, le moteur de Safari (chromium par défaut)
// Sans --pages, les pages viennent du sitemap.xml du site (échantillon réparti si plus de --max).
// Lecture seule : le navigateur bloque tout envoi (POST, PUT, PATCH, DELETE).
import { chromium, webkit } from "playwright";
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as R from "./regles.mjs";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const sites = JSON.parse(readFileSync(fileURLToPath(new URL("../sites.json", import.meta.url)), "utf8"));
const nomSite = opt("--site");
const site = nomSite ? sites[nomSite] : null;
if (nomSite && !site) { console.error(`Site inconnu : ${nomSite}. Connus : ${Object.keys(sites).join(", ")}`); process.exit(2); }
const BASE = (opt("--url") || site?.url || args.find((a) => /^https?:\/\//.test(a)) || "").replace(/\/$/, "");
if (!BASE) { console.error("Indiquer une adresse ou --site <nom>."); process.exit(2); }
const MAX = +(opt("--max") || site?.max || 40);
const TAILLES = {
  telephone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  ordinateur: { width: 1280, height: 800 },
};

async function pages() {
  const liste = opt("--pages")?.split(",") || site?.pages;
  if (liste) return liste.map((p) => BASE + (p.startsWith("/") ? p : "/" + p));
  try {
    const xml = await (await fetch(BASE + "/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, BASE));
    if (urls.length <= MAX) return urls;
    const pas = urls.length / MAX; // échantillon réparti sur tout le site
    return Array.from({ length: MAX }, (_, i) => urls[Math.floor(i * pas)]);
  } catch { return [BASE + "/"]; }
}

// Exécutée dans la page. S = seuils et règles sérialisées.
function controles(S) {
  const out = {}, W = innerWidth;
  const vis = (el) => { const r = el.getBoundingClientRect(), st = getComputedStyle(el); return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && !el.closest('[aria-hidden="true"]') && !(el.closest("details:not([open])") && !el.closest("summary")) && st.visibility !== "hidden" && st.display !== "none" && +st.opacity > 0.05; };
  const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id; else if (el.classList.length) s += "." + [...el.classList].slice(0, 2).join("."); const t = (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30); return t ? `${s} « ${t} »` : s; };
  const all = [...document.querySelectorAll("body *")].filter(vis);
  // 1. Débordement horizontal
  out.debordementPage = document.documentElement.scrollWidth > W + 1 ? document.documentElement.scrollWidth - W : 0;
  out.horsCadre = all.filter((el) => { const r = el.getBoundingClientRect(); if (r.right <= W + 1) return false; let p = el.parentElement; while (p) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return false; p = p.parentElement; } return true; }).slice(0, 5).map(sel);
  // scrollWidth est arrondi au pixel : on confirme avec la largeur réelle du texte (correctif Dashly du 17.12.2026).
  const texteDeborde = (el) => { const cs = getComputedStyle(el), r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width > el.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0) + 1; };
  out.texteQuiDeborde = all.filter((el) => ["BUTTON", "TD", "TH", "SPAN", "B", "A", "LABEL"].includes(el.tagName) && getComputedStyle(el).overflow === "visible" && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && getComputedStyle(el).display !== "inline" && texteDeborde(el)).slice(0, 5).map(sel);
  // 2. Cibles tactiles (écrans tactiles seulement). Lien dans une phrase et case cochée par son étiquette : admis.
  if (S.tactile) {
    const inter = all.filter((el) => el.matches("a[href],button,input:not([type=hidden]),select,textarea,[role=button],summary"));
    out.ciblesPetites = inter.filter((el) => {
      if (el.tagName === "A" && getComputedStyle(el).display === "inline" && el.closest("p,li,td,figcaption,small")) return false;
      if (el.tagName === "INPUT" && /^(checkbox|radio)$/.test(el.type)) { const lab = el.closest("label") || (el.id && document.querySelector(`label[for="${el.id}"]`)); if (lab) { const lr = lab.getBoundingClientRect(); if (lr.height >= S.cible && lr.width >= S.cible) return false; } }
      const r = el.getBoundingClientRect(); return r.height < S.cible || r.width < S.cible;
    }).slice(0, 8).map((el) => { const r = el.getBoundingClientRect(); return `${sel(el)} (${Math.round(r.width)}×${Math.round(r.height)})`; });
  }
  // 3. Texte affiché : tiret cadratin et dates
  const txt = document.body.innerText;
  const extraits = (re) => [...new Set((txt.match(new RegExp(".{0,25}(?:" + re + ").{0,25}", "g")) || []).map((s) => s.trim()))].slice(0, 4);
  out.cadratin = extraits("\u2014");
  out.datesIso = extraits(S.dateIso);
  out.milliersEspace = extraits("\\d[\u202f\u00a0]\\d{3}(?![\\d.,])");
  out.datesBarre = /^fr/i.test(document.documentElement.lang || "fr") ? extraits(S.dateBarre) : [];
  return out;
}

const REGLES = [
  ["debordementPage", "Page plus large que l'écran", (v) => (v ? [`${v} px de trop`] : [])],
  ["horsCadre", "Élément hors du cadre"],
  ["texteQuiDeborde", "Texte qui déborde de son bouton ou de sa cellule"],
  ["ciblesPetites", `Cible de moins de ${R.CIBLE_MIN} px`],
  ["cadratin", "Tiret cadratin affiché"],
  ["datesIso", "Date au format AAAA-MM-JJ affichée"],
  ["datesBarre", "Date au format jj/mm/aaaa affichée"],
  ["milliersEspace", "Milliers séparés par une espace (1'000 attendu)"],
];

const MOTEUR = opt("--moteur") === "webkit" ? webkit : chromium; // 17.12.2026 : Safari = WebKit
const browser = await MOTEUR.launch();
const liste = await pages();
const constats = []; // { page, taille, regle, details[] }
for (const [taille, vp] of Object.entries(TAILLES)) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1, locale: "fr-CH" });
  await ctx.route("**/*", (r) => (/^(POST|PUT|PATCH|DELETE)$/.test(r.request().method()) ? r.abort() : r.continue()));
  const page = await ctx.newPage();
  for (const url of liste) {
    const chemin = url.slice(BASE.length) || "/";
    try {
      await page.goto(url, { waitUntil: "load", timeout: 30000 });
      await page.waitForTimeout(600);
      const c = await page.evaluate(controles, { tactile: !!vp.hasTouch, cible: R.CIBLE_MIN, dateIso: R.DATE_ISO_TEXTE.source, dateBarre: R.DATE_BARRE.source });
      for (const [cle, libelle, f] of REGLES) {
        const d = f ? f(c[cle]) : c[cle] || [];
        if (d.length) constats.push({ page: chemin, taille, regle: libelle, details: d });
      }
    } catch (e) { constats.push({ page: chemin, taille, regle: "Page inaccessible", details: [String(e.message).split("\n")[0].slice(0, 120)] }); }
  }
  await ctx.close();
}
await browser.close();

// Rapport : un même défaut (souvent dans l'en-tête) est regroupé sur toutes les pages où il apparaît.
const groupes = new Map();
for (const c of constats) for (const d of c.details) {
  const k = `${c.regle}\u0000${c.taille}\u0000${d}`;
  if (!groupes.has(k)) groupes.set(k, { regle: c.regle, taille: c.taille, element: d, pages: [] });
  if (!groupes.get(k).pages.includes(c.page)) groupes.get(k).pages.push(c.page);
}
const lignes = [...groupes.values()].sort((a, b) => b.pages.length - a.pages.length || a.regle.localeCompare(b.regle));
const esc = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const pagesTxt = (p) => (p.length > 3 ? `${p.length} pages (${p.slice(0, 2).map((x) => `\`${esc(x)}\``).join(", ")}…)` : p.map((x) => `\`${esc(x)}\``).join(", "));
let md = `### Interface dans le navigateur : ${BASE}\n\n${liste.length} page(s) vue(s) sur téléphone (390 px, tactile) et ordinateur (1280 px), moteur ${MOTEUR === webkit ? "WebKit (Safari)" : "Chromium"}. `;
md += lignes.length
  ? `**${lignes.length} défaut(s) distinct(s).**\n\n| Règle | Écran | Élément ou extrait | Où |\n|---|---|---|---|\n` + lignes.map((g) => `| ${g.regle} | ${g.taille} | ${esc(g.element)} | ${pagesTxt(g.pages)} |`).join("\n") + "\n"
  : "Aucun constat.\n";
console.log(md);
if (opt("--sortie")) writeFileSync(opt("--sortie"), md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
process.exit(args.includes("--bloquant") && lignes.length ? 1 : 0);
