import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { comparer, extraire, DEBUT, FIN } from '../controles/regles-communes.mjs';

const reference = readFileSync(new URL('../regles-communes.md', import.meta.url), 'utf8');
const bloc = reference.slice(reference.indexOf(DEBUT), reference.indexOf(FIN) + FIN.length);

test('la référence contient un seul bloc, sans tiret cadratin', () => {
  assert.ok(extraire(reference));
  assert.ok(!bloc.includes('\u2014')); // qualite-ignore
});

test('bloc recopié tel quel : identique', () => {
  assert.equal(comparer(reference, `# Projet\n\nIntro.\n\n${bloc}\n\n## Autre\n`).ok, true);
});

test('fins de ligne Windows et espaces de fin ignorés', () => {
  const cible = bloc.split('\n').map((l) => `${l}  `).join('\r\n');
  assert.equal(comparer(reference, cible).ok, true);
});

test('une règle modifiée est signalée avec la ligne', () => {
  const cible = bloc.replace('Claude fusionne si les garde-fous sont verts', 'Seb fusionne toujours');
  const r = comparer(reference, cible);
  assert.equal(r.ok, false);
  assert.match(r.trouve, /Seb fusionne toujours/);
});

test('bloc absent ou en double : signalé', () => {
  assert.equal(comparer(reference, '# CLAUDE.md sans bloc\n').ok, false);
  assert.equal(comparer(reference, `${bloc}\n${bloc}`).ok, false);
});
