import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { controler } from '../controles/emails.mjs';

function depot(fichiers) {
  const d = mkdtempSync(join(tmpdir(), 'emails-'));
  for (const [f, t] of Object.entries(fichiers)) {
    mkdirSync(join(d, f, '..'), { recursive: true });
    writeFileSync(join(d, f), t);
  }
  return d;
}

test('envoi avec plafond, workflow sans Brevo : ok', () => {
  const d = depot({
    'api/form.php': "<?php $ch = curl_init('https://api.brevo.com/v3/smtp/email');",
    'api/_plafond.php': '<?php function plafond_jour($d, $s, $m) {}',
    '.github/workflows/deploy.yml': 'jobs:\n  a:\n    steps:\n      - run: echo ok\n',
  });
  try { assert.equal(controler(d).ok, true); } finally { rmSync(d, { recursive: true }); }
});

test('envoi sans plafond : signalé', () => {
  const d = depot({ 'app/mail.js': 'fetch("https://api.brevo.com/v3/smtp/email")' });
  try {
    const r = controler(d);
    assert.equal(r.ok, false);
    assert.match(r.ecarts[0].raison, /sans plafond/);
  } finally { rmSync(d, { recursive: true }); }
});

test('appel Brevo dans un workflow : signalé, même avec un plafond ; commentaire ignoré', () => {
  const d = depot({
    'app/plafond.js': 'function plafondJour() {}',
    '.github/workflows/sauvegarde.yml': '# alerte par api.brevo.com retirée\n      - run: curl https://api.brevo.com/v3/smtp/email\n',
  });
  try {
    const r = controler(d);
    assert.equal(r.ok, false);
    assert.equal(r.ecarts.length, 1);
    assert.equal(r.ecarts[0].ligne, 2);
  } finally { rmSync(d, { recursive: true }); }
});

test('aucun envoi d\'e-mail : ok ; tests et node_modules ignorés', () => {
  const d = depot({
    'index.html': '<p>Bonjour</p>',
    'tests/mail.test.mjs': 'smtp/email',
    'node_modules/x/index.js': 'smtp/email',
  });
  try { assert.equal(controler(d).ok, true); } finally { rmSync(d, { recursive: true }); }
});
