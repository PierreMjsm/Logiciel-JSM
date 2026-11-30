import { test } from 'node:test';
import assert from 'node:assert/strict';
import { miniState, mark } from './fixtures/mini-state.js';
import { cleQuota, lignesQuotas, quotaDe, comptesJour, alertesQuota, messageQuota } from '../../src/core/quotas.js';

test('une ligne de quotas par période : Pédibus et Mercredi par trimestre, chaque vacances, exceptionnelles, ADO', () => {
  const s = miniState();
  assert.equal(cleQuota(s.params, 'pedibus', '2026-09-03'), 'pedibus-T1');
  assert.equal(cleQuota(s.params, 'mercredi', '2027-01-06'), 'mercredi-T2');
  assert.equal(cleQuota(s.params, 'toussaint', '2026-10-20'), 'toussaint');
  const l = lignesQuotas();
  assert.deepEqual(l.slice(0, 6).map(([k]) => k), ['pedibus-T1', 'pedibus-T2', 'pedibus-T3', 'mercredi-T1', 'mercredi-T2', 'mercredi-T3']);
  assert.ok(l.some(([k, lab]) => k === 'juillet' && /Vacances/.test(lab)));
  assert.ok(l.some(([k]) => k === 'exceptionnel') && l.some(([k]) => k === 'ado'));
});

test('comptes du jour par tranche (groupe à cette date) : P, KT et C comptent, pas A ni E', () => {
  const s = miniState();
  mark(s, 'c1', 'mercredi', '2026-09-02', 'P', 'matin');
  mark(s, 'c2', 'mercredi', '2026-09-02', 'A', 'matin');
  mark(s, 'c3', 'mercredi', '2026-09-02', 'P', 'matin');
  mark(s, 'c5', 'mercredi', '2026-09-02', 'P', 'aprem');
  assert.deepEqual(comptesJour(s, 'mercredi', '2026-09-02', 'matin'), { '8-10 ans': 1, '6-8 ans': 1, total: 2 });
  assert.deepEqual(comptesJour(s, 'mercredi', '2026-09-02', 'aprem'), { '3 ans': 1, total: 1 });
});

test('alertes : atteint (= quota) ou dépassé (> quota), par tranche et au total ; rien sans quota', () => {
  const s = miniState();
  mark(s, 'c1', 'toussaint', '2026-10-20', 'P');
  mark(s, 'c2', 'toussaint', '2026-10-20', 'P');
  mark(s, 'c3', 'toussaint', '2026-10-20', 'P');
  mark(s, 'c1', 'toussaint', '2026-10-21', 'P');
  const cols = [{ date: '2026-10-20', slot: '' }, { date: '2026-10-21', slot: '' }];
  assert.deepEqual(alertesQuota(s, 'toussaint', cols), []);
  s.params.quotas = { toussaint: { '8-10 ans': 2, total: 2 } };
  assert.deepEqual(quotaDe(s.params, 'toussaint', '2026-10-20'), { '8-10 ans': 2, total: 2 });
  const a = alertesQuota(s, 'toussaint', cols);
  assert.deepEqual(a.map((x) => [x.date, x.groupe, x.n, x.max, x.etat]), [
    ['2026-10-20', '8-10 ans', 2, 2, 'atteint'],
    ['2026-10-20', 'total', 3, 2, 'depasse'],
  ]);
  assert.equal(messageQuota(a[0]), 'Attention : quota atteint pour les 8-10 ans le mar. 20/10 (2/2).');
  assert.equal(messageQuota(a[1]), 'Attention : quota dépassé au total le mar. 20/10 (3/2).');
  assert.equal(messageQuota({ ...a[0], slot: 'matin' }), 'Attention : quota atteint pour les 8-10 ans le mar. 20/10 matin (2/2).');
});

test('quota à 0 ou vide = pas de quota', () => {
  const s = miniState();
  mark(s, 'c1', 'toussaint', '2026-10-20', 'P');
  s.params.quotas = { toussaint: { '8-10 ans': 0, total: '' } };
  assert.deepEqual(alertesQuota(s, 'toussaint', [{ date: '2026-10-20', slot: '' }]), []);
});
