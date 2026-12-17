// Contrôle du code : ce qui doit être signalé, ce qui ne doit pas l'être.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../controles/statique.mjs", import.meta.url));
const D = "\u2014";

function depot(fichiers) {
  const dir = mkdtempSync(join(tmpdir(), "sq-"));
  const g = (...a) => execFileSync("git", a, { cwd: dir, stdio: "ignore" });
  g("init", "-q", "-b", "main"); g("config", "user.email", "t@t"); g("config", "user.name", "t");
  writeFileSync(join(dir, "vide.txt"), ""); g("add", "."); g("commit", "-qm", "base");
  for (const [f, t] of Object.entries(fichiers)) { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), t); }
  g("add", "."); g("commit", "-qm", "ajout");
  return dir;
}
const lance = (dir, ...a) => spawnSync("node", [SCRIPT, "--base", "HEAD~1", ...a], { cwd: dir, encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "", GITHUB_STEP_SUMMARY: "" } });

test("signale le tiret cadratin affiché, une locale fr-FR et une date jj/mm/aaaa", () => {
  const r = lance(depot({ "index.html": `<p>Prix ${D} sur devis</p>\n<p>Le 17/12/2026</p>`, "app.js": "x.toLocaleDateString('fr-FR')\nn.toLocaleString()\n" }));
  assert.match(r.stdout, /index\.html:1 {2}Tiret cadratin/);
  assert.match(r.stdout, /index\.html:2 {2}Date/);
  assert.match(r.stdout, /app\.js:1 {2}Locale/);
  assert.match(r.stdout, /app\.js:2 {2}Locale/);
  assert.equal(r.status, 0, "signalement seulement par défaut");
});

test("ne signale pas le code qui cherche ou retire le tiret, les commentaires, fr-CH, l'anglais, les tests", () => {
  const r = lance(depot({
    "a.js": `t.replace(/${D}/g, ",")\nif (/[${D}]/.test(t)) err()\n// exemple ${D} dans un commentaire\nd.toLocaleDateString('fr-CH')\n`,
    "b.py": `if '${D}' in txt:\n    pass\n`,
    "en/page.html": "<p>Updated 17/12/2026</p>",
    "tests/x.test.js": `assert.ok(!s.includes("${D}"))`,
    "node_modules/lib/i.js": `"${D}"`,
  }));
  assert.match(r.stdout, /aucun constat/, r.stdout);
});

test("--bloquant fait échouer, --complet lit tout le dépôt", () => {
  const dir = depot({ "p.html": `<h1>Titre ${D} sous-titre</h1>` });
  assert.equal(lance(dir, "--bloquant").status, 1);
  const c = spawnSync("node", [SCRIPT, "--complet"], { cwd: dir, encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "", GITHUB_STEP_SUMMARY: "" } });
  assert.match(c.stdout, /1 constat/);
});
