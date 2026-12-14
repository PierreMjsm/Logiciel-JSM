import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, openApp } from './harness.js';
import { miniState, mark } from '../core/fixtures/mini-state.js';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });
const CLOCK = '2026-10-20T10:00:00';

function donnees() {
  const s = miniState();
  mark(s, 'c1', 'toussaint', '2026-10-20', 'P'); // LOUISE 8-10 ans
  mark(s, 'c3', 'toussaint', '2026-10-20', 'P'); // NOAH 6-8 ans
  mark(s, 'c5', 'toussaint', '2026-10-20', 'P'); // ZOE 3 ans
  return s;
}

test('listes : une case par liste (toutes cochées), confirmation avant impression, seules les cochées partent', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: donnees(), config: { profil: 'Pierre' }, clock: CLOCK });
  await page.locator('nav a[data-id=listes]').click();
  await page.locator('main input[type=date]').fill('2026-10-20');
  await page.locator('.sheet').first().waitFor();
  const cases = page.locator('.sheet input[name=imprimer]');
  assert.equal(await cases.count(), 3);
  for (let i = 0; i < 3; i++) assert.equal(await cases.nth(i).isChecked(), true);
  await page.locator('.sheet', { hasText: '3 ans' }).locator('input[name=imprimer]').uncheck();
  await page.getByRole('button', { name: 'Imprimer', exact: true }).click();
  const m = page.locator('.modal');
  assert.match(await m.innerText(), /Imprimer les 2 listes cochées \?/);
  assert.match(await m.innerText(), /6-8 ans[\s\S]*8-10 ans/);
  assert.doesNotMatch(await m.innerText(), /3 ans/);
  await m.getByRole('button', { name: 'Imprimer' }).click();
  await page.waitForFunction(() => window.__printed.length === 1);
  const printed = await page.evaluate(() => window.__printed[0].html);
  assert.equal((printed.match(/<section class="page/g) || []).length, 2);
  assert.doesNotMatch(printed, /ZOE/);
  // Une case décochée pour toute la famille de listes : la case « Vacances » en haut.
  await page.locator('main .tools label', { hasText: 'Vacances' }).locator('input').uncheck();
  for (let i = 0; i < 3; i++) assert.equal(await cases.nth(i).isChecked(), false);
  await page.locator('main .tools label', { hasText: 'Vacances' }).locator('input').check();
  for (let i = 0; i < 3; i++) assert.equal(await cases.nth(i).isChecked(), true);
  assert.deepEqual(errors, []);
});

test('vacances : colonne paiement dans l’appli seulement (reste dû, CB par défaut, Entrée enregistre)', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: donnees(), config: { profil: 'Pierre' }, clock: CLOCK });
  await page.locator('nav a[data-id=listes]').click();
  await page.locator('main input[type=date]').fill('2026-10-20');
  const ligne = page.locator('.sheet tr', { hasText: 'LOUISE' });
  assert.match(await ligne.locator('td.paiement').innerText(), /reste 14,00\s€/);
  assert.equal(await ligne.locator('select[name=mode]').inputValue(), 'carte');
  await ligne.locator('input[name=montant]').fill('14');
  await ligne.locator('input[name=montant]').press('Enter');
  await page.waitForTimeout(200);
  const p = await page.evaluate(() => window.__appended.find((x) => x.path[0] === 'payments').value);
  assert.deepEqual([p.familyId, p.childId, p.montant, p.mode, p.date, p.affectations], ['f1', 'c1', 14, 'carte', '2026-10-20', [{ poste: 'toussaint', montant: 14, childId: 'c1' }]]);
  assert.match(await page.locator('.sheet tr', { hasText: 'LOUISE' }).locator('td.paiement').innerText(), /✓ réglé/);
  await page.getByRole('button', { name: 'Enregistrer en PDF' }).click();
  await page.locator('.modal').getByRole('button', { name: 'Enregistrer en PDF' }).click();
  await page.waitForFunction(() => window.__printed.length === 1);
  const html = await page.evaluate(() => window.__printed[0].html);
  assert.doesNotMatch(html, /Paiement|reste|réglé|impayé/i, 'rien sur le paiement sur le papier');
  assert.deepEqual(errors, []);
});

test('Pédibus et mercredi : signe « impayé » à côté du nom dans l’appli, jamais sur le papier', async () => {
  const s = miniState();
  mark(s, 'c1', 'pedibus', '2026-11-12', 'P'); // famille DURAND : rien réglé → impayé
  mark(s, 'c5', 'pedibus', '2026-11-12', 'P'); // famille MOREAU : à jour
  s.payments = { x: { familyId: 'f2', childId: 'c5', date: '2026-11-01', montant: 500, mode: 'cheque', affectations: [{ poste: 'pedibus-T1', montant: 500, childId: 'c5' }] } };
  const { page, errors } = await openApp(browser, server.url, { base: s, config: { profil: 'Pierre' }, clock: '2026-11-12T10:00:00' });
  await page.locator('nav a[data-id=listes]').click();
  await page.locator('main input[type=date]').fill('2026-11-12');
  await page.locator('.sheet').first().waitFor();
  const louise = page.locator('.sheet tr', { hasText: 'LOUISE' });
  assert.match(await louise.innerText(), /impayé/);
  assert.match(await louise.locator('.chip.impaye').getAttribute('title'), /Famille DURAND : .* dû à ce jour/);
  assert.doesNotMatch(await page.locator('.sheet tr', { hasText: 'ZOE' }).innerText(), /impayé/);
  assert.equal(await page.locator('.sheet td.paiement').count(), 0, 'pas de colonne paiement sur le Pédibus');
  await page.getByRole('button', { name: 'Imprimer', exact: true }).click();
  await page.locator('.modal').getByRole('button', { name: 'Imprimer' }).click();
  await page.waitForFunction(() => window.__printed.length === 1);
  assert.doesNotMatch(await page.evaluate(() => window.__printed[0].html), /impayé/i);
  assert.deepEqual(errors, []);
});
