import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, openApp } from './harness.js';
import { miniState, mark } from '../core/fixtures/mini-state.js';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });

test('Paramètres : quotas par période et par tranche d’âge (vide = pas de quota)', async () => {
  const s = miniState();
  const { page, errors } = await openApp(browser, server.url, { base: s, config: { profil: 'Pierre' } });
  await page.locator('nav a[data-id=parametres]').click();
  const sec = page.locator('section', { hasText: 'Quotas d\'enfants' });
  await sec.locator('input[name="quota|toussaint|8-10 ans"]').fill('12');
  await sec.locator('input[name="quota|toussaint|8-10 ans"]').blur();
  await sec.locator('input[name="quota|mercredi-T1|total"]').fill('40');
  await sec.locator('input[name="quota|mercredi-T1|total"]').blur();
  await page.waitForTimeout(200);
  let o = await page.evaluate(() => window.__appended.map((x) => [x.path.join('.'), x.value]));
  assert.deepEqual(o.filter(([p]) => p.startsWith('params.quotas')), [['params.quotas.toussaint.8-10 ans', 12], ['params.quotas.mercredi-T1.total', 40]]);
  await sec.locator('input[name="quota|toussaint|8-10 ans"]').fill('');
  await sec.locator('input[name="quota|toussaint|8-10 ans"]').blur();
  await page.waitForTimeout(200);
  o = await page.evaluate(() => window.__appended.map((x) => [x.path.join('.'), x.value]));
  assert.deepEqual(o.at(-1), ['params.quotas.toussaint.8-10 ans', null]);
  assert.equal(await sec.locator('input[name="quota|toussaint|Plus présent"]').count(), 0);
  assert.deepEqual(errors, []);
});

test('Présences : case en rouge et message quand le quota est atteint ; alerte à la saisie, sans bloquer', async () => {
  const s = miniState();
  s.params.quotas = { toussaint: { '8-10 ans': 2, total: 3 } };
  mark(s, 'c1', 'toussaint', '2026-10-20', 'P');
  mark(s, 'c2', 'toussaint', '2026-10-20', 'P');
  mark(s, 'c3', 'toussaint', '2026-10-20', 'P');
  mark(s, 'c1', 'toussaint', '2026-10-21', 'P');
  mark(s, 'c3', 'toussaint', '2026-10-21', 'P');
  const { page, errors } = await openApp(browser, server.url, { base: s, config: { profil: 'Pierre' } });
  await page.locator('nav a[data-id=presences]').click();
  await page.locator('select[name=activity]').selectOption('toussaint');
  const ci = async (date) => page.locator(`td[data-k="c1|${date}|"]`).getAttribute('data-c');
  const c20 = await ci('2026-10-20'), c21 = await ci('2026-10-21');
  const cell = (g, i) => page.locator(`tr.count td[data-g="${g}"][data-ci="${i === 0 ? c20 : c21}"]`);
  assert.match(await cell('8-10 ans', 0).getAttribute('class'), /quota-atteint/);
  assert.match(await cell('8-10 ans', 0).getAttribute('title'), /Quota : 2/);
  assert.equal(await cell('8-10 ans', 0).evaluate((td) => getComputedStyle(td).backgroundColor), 'rgb(254, 226, 226)', 'vraiment en rouge à l’écran');
  assert.match(await cell('Total présents', 0).getAttribute('class'), /quota-atteint/);
  assert.doesNotMatch(await cell('8-10 ans', 1).getAttribute('class') || '', /quota/);
  const msg = await page.locator('.quota-alerte').innerText();
  assert.match(msg, /Quota atteint : 8-10 ans le mar\. 20\/10 \(2\/2\) · total le mar\. 20\/10 \(3\/3\)/);
  // Le 21/10 : JULES (8-10 ans) arrive → 2/2 atteint : alerte, mais la présence est bien enregistrée.
  await page.locator('td[data-k="c2|2026-10-21|"]').click();
  await page.waitForTimeout(200);
  assert.match(await page.locator('.toast').last().innerText(), /Attention : quota atteint pour les 8-10 ans le mer\. 21\/10 \(2\/2\)/);
  const o = await page.evaluate(() => window.__appended.map((x) => [x.path.join('.'), x.value]));
  assert.deepEqual(o.at(-1), ['presences.c2|toussaint|2026-10-21|', 'P']);
  assert.match(await cell('8-10 ans', 1).getAttribute('class'), /quota-atteint/);
  assert.match(await page.locator('.quota-alerte').innerText(), /8-10 ans le mer\. 21\/10 \(2\/2\)/);
  assert.deepEqual(errors, []);
});
