import { test } from 'node:test';
import assert from 'node:assert/strict';
import { miniState, mark } from './fixtures/mini-state.js';
import { cafPeriode, previsionnel, unAnAvant } from '../../src/core/caf.js';

function etats() {
  const avant = miniState();
  avant.year = '2025-2026';
  const s = miniState();
  for (const x of [avant, s]) x.params.cafAutres = { ...x.params.cafAutres, mercrediMatin: 4, mercrediAprem: 4, vacancesJournee: 8 };
  return { avant, s, etats: [{ label: '2025-2026', state: avant }, { label: '2026-2027', state: s }] };
}
const ligne = (r, sec, id) => r.sections.find((x) => x.id === sec).lignes.find((l) => l.id === id);

test('période au choix : mêmes règles que l’année civile, bornée aux dates données', () => {
  const { avant, s, etats: e } = etats();
  mark(avant, 'c1', 'mercredi', '2026-03-04', 'P', 'matin');
  mark(s, 'c1', 'mercredi', '2026-09-02', 'P', 'matin');
  mark(s, 'c1', 'mercredi', '2026-09-09', 'P', 'matin');
  const r = cafPeriode(e, '2026-09-01', '2026-12-31', '2026-12-31');
  assert.deepEqual(ligne(r, 'peri', 'mercredi').total.realise, { presences: 2, heures: 8 });
  assert.equal(unAnAvant('2027-01-01'), '2026-01-01');
  assert.equal(unAnAvant('2028-02-29'), '2027-02-28', '29 février');
});

test('prévisionnel : base = mêmes dates un an avant, croissance globale, % par activité, arrondi à l’heure', () => {
  const { avant, s, etats: e } = etats();
  mark(avant, 'c1', 'mercredi', '2026-03-04', 'P', 'matin'); // 6 ans et + : 4 h
  mark(avant, 'c5', 'mercredi', '2026-03-04', 'P', 'matin'); // 3 ans : 4 h
  for (const d of ['2026-10-19', '2026-10-20', '2026-10-21']) mark(s, 'c1', 'toussaint', d, 'P'); // 24 h
  const p = previsionnel(e, { du: '2027-01-01', au: '2027-12-31', global: 10, parLigne: { 'extra|toussaint': 50 } }, '2026-12-14');
  assert.deepEqual([p.base.du, p.base.au], ['2026-01-01', '2026-12-31']);
  const me = ligne(p, 'peri', 'mercredi');
  assert.equal(me.pourcent, 10, 'global par défaut');
  assert.deepEqual([me.tranches['3'].base, me.tranches['3'].prevu, me.tranches['6'].prevu], [4, 4, 4], '4 h × 1,10 = 4,4 → 4');
  const to = ligne(p, 'extra', 'toussaint');
  assert.equal(to.pourcent, 50);
  assert.deepEqual([to.tranches['6'].base, to.tranches['6'].prevu, to.total.base, to.total.prevu], [24, 36, 24, 36]);
  assert.equal(p.sections.find((x) => x.id === 'extra').total.prevu, 36);
  assert.equal(p.total.prevu, 44);
});

test('prévisionnel : une case corrigée à la main l’emporte et reste signalée ; financier avec hausse des tarifs', () => {
  const { s, etats: e } = etats();
  for (const d of ['2026-10-19', '2026-10-20']) mark(s, 'c1', 'toussaint', d, 'P');
  const p = previsionnel(e, { du: '2027-01-01', au: '2027-12-31', global: 0, tarifs: 10, manuel: { 'extra|toussaint|6': 40 } }, '2026-12-14');
  const to = ligne(p, 'extra', 'toussaint');
  assert.deepEqual([to.tranches['6'].base, to.tranches['6'].prevu, to.tranches['6'].manuel], [16, 40, true]);
  assert.equal(to.total.prevu, 40);
  // Financier : facturé de la base × (heures prévues / heures de base de la section) × (1 + hausse des tarifs).
  const f = p.recettes.find((x) => x.id === 'extra');
  assert.equal(f.base, 28);
  assert.equal(f.prevu, Math.round(28 * (40 / 16) * 1.1 * 100) / 100);
});
