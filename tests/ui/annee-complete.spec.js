// Solidité sur toute l'année : chaque écran s'ouvre sans erreur, à des dates clés
// (rentrée, Noël à cheval sur deux années, printemps, été, après la fin de l'année),
// avec une année pleine de présences et de règlements.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, openApp } from './harness.js';
import { miniState } from '../core/fixtures/mini-state.js';

const ECRANS = ['listes', 'presences', 'enfants', 'preinscriptions', 'compta', 'reglements', 'attestation', 'trombi', 'mailings', 'caf', 'stats', 'ado', 'carte', 'parametres', 'historique', 'import'];

function anneePleine() {
  const base = miniState();
  const modeles = Object.values(base.children);
  const s = { ...base, children: {}, families: {}, presences: {}, payments: {} };
  for (let f = 0; f < 60; f++) s.families[`f${f}`] = { ...base.families.f1, nom: `FAMILLE${f}` };
  for (let c = 0; c < 120; c++) s.children[`c${c}`] = { ...modeles[c % 4], familyId: `f${c % 60}`, prenom: `ENFANT${c}` };
  const d = new Date('2026-09-01T12:00:00Z');
  while (d < new Date('2027-08-01T00:00:00Z')) {
    const jour = d.getUTCDay(); const iso = d.toISOString().slice(0, 10); const mois = d.getUTCMonth();
    for (let c = 0; c < 120; c += 2) {
      if (jour === 3) s.presences[`c${c}|mercredi|${iso}|matin`] = 'P';
      else if (jour >= 1 && jour <= 5) s.presences[`c${c}|${mois === 6 ? 'juillet' : 'pedibus'}|${iso}|`] = c % 10 ? 'P' : 'A';
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  for (let p = 0; p < 300; p++) s.payments[`p${p}`] = { familyId: `f${p % 60}`, date: `2026-1${p % 3}-0${1 + (p % 9)}`, montant: 50, mode: p % 2 ? 'cheque' : 'carte', affectations: [{ poste: 'pedibus-T1', montant: 50, childId: `c${(p % 60) * 2}` }] };
  return s;
}

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });

for (const date of ['2026-09-02T09:00:00', '2026-12-31T18:00:00', '2027-01-04T08:00:00', '2027-03-15T10:00:00', '2027-07-30T10:00:00', '2027-08-20T10:00:00', '2027-09-15T10:00:00']) {
  test(`tous les écrans s'ouvrent sans erreur le ${date.slice(0, 10)}`, { timeout: 120000 }, async () => {
    const { page, errors } = await openApp(browser, server.url, { base: anneePleine(), config: { profil: 'Pierre' }, clock: date });
    for (const id of ECRANS) {
      await page.locator(`nav a[data-id="${id}"]`).click();
      await page.waitForFunction(() => !document.querySelector('#main .loading'), null, { timeout: 15000 });
      const err = await page.locator('#main > .error').count();
      assert.equal(err, 0, `${id} : ${err ? await page.locator('#main > .error').first().innerText() : ''}`);
    }
    assert.deepEqual(errors, [], date);
  });
}
