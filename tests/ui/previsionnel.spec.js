import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, openApp } from './harness.js';
import { miniState, mark } from '../core/fixtures/mini-state.js';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });

function donnees() {
  const s = miniState();
  s.params.cafAutres = { ...s.params.cafAutres, vacancesJournee: 8, mercrediMatin: 4, mercrediAprem: 4 };
  for (const d of ['2026-10-19', '2026-10-20']) mark(s, 'c1', 'toussaint', d, 'P'); // 16 h
  mark(s, 'c5', 'mercredi', '2026-09-02', 'P', 'matin'); // 3 ans : 4 h
  return s;
}

test('prévisionnel CAF : dates au choix, croissance globale et par activité, cases modifiables, tout est retenu', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: donnees(), config: { profil: 'Pierre' }, clock: '2026-12-14T10:00:00' });
  await page.locator('nav a[data-id=caf]').click();
  await page.locator('main select[name=vue]').selectOption('previsionnel');
  const main = page.locator('main');
  assert.equal(await main.locator('input[name=prev-du]').inputValue(), '2027-01-01');
  assert.equal(await main.locator('input[name=prev-au]').inputValue(), '2027-12-31');
  assert.match(await main.innerText(), /Base : du 01\/01\/2026 au 31\/12\/2026/);
  const to = main.locator('tr', { hasText: 'Vacances Toussaint' });
  assert.equal(await to.locator('input[name="prevu|extra|toussaint|6"]').inputValue(), '16');
  // Croissance globale 10 % : 16 h → 18 h (17,6 arrondi).
  await main.locator('input[name=prev-global]').fill('10');
  await main.locator('input[name=prev-global]').press('Enter');
  await page.waitForTimeout(200);
  assert.equal(await to.locator('input[name="prevu|extra|toussaint|6"]').inputValue(), '18');
  // % propre à la Toussaint : 50 % → 24 h.
  await to.locator('input[name="pc|extra|toussaint"]').fill('50');
  await to.locator('input[name="pc|extra|toussaint"]').press('Enter');
  await page.waitForTimeout(200);
  assert.equal(await to.locator('input[name="prevu|extra|toussaint|6"]').inputValue(), '24');
  // Case corrigée à la main : elle reste, et elle est signalée.
  await to.locator('input[name="prevu|extra|toussaint|6"]').fill('30');
  await to.locator('input[name="prevu|extra|toussaint|6"]').press('Enter');
  await page.waitForTimeout(200);
  assert.match(await to.locator('input[name="prevu|extra|toussaint|6"]').getAttribute('class'), /manuel/);
  assert.match(await main.locator('tr', { hasText: 'Total extrascolaire' }).innerText(), /30 h/);
  const o = await page.evaluate(() => window.__appended.map((x) => [x.path.join('.'), x.value]));
  assert.deepEqual(o.filter(([p]) => p.startsWith('params.previsionnel')), [
    ['params.previsionnel.global', 10],
    ['params.previsionnel.parLigne.extra|toussaint', 50],
    ['params.previsionnel.manuel.extra|toussaint|6', 30],
  ]);
  // Remettre le calcul automatique sur la case.
  await to.getByRole('button', { name: '↺' }).click();
  await page.waitForTimeout(200);
  assert.equal(await to.locator('input[name="prevu|extra|toussaint|6"]').inputValue(), '24');
  // Export et impression du prévisionnel.
  await page.getByRole('button', { name: /Exporter pour Excel/ }).click();
  const saved = await page.evaluate(() => window.__saved.at(-1));
  assert.match(saved.fileName, /Prévisionnel CAF 2027/);
  assert.match(saved.text, /Extrascolaire;Vacances Toussaint;50;6 ans et \+;16;24/);
  await page.getByRole('button', { name: 'Imprimer' }).click();
  assert.match(await page.evaluate(() => window.__printed.at(-1).html), /Prévisionnel CAF[\s\S]*01\/01\/2027 au 31\/12\/2027/);
  assert.deepEqual(errors, []);
});

test('prévisionnel CAF : réglages déjà enregistrés repris à l’ouverture', async () => {
  const s = donnees();
  s.params.previsionnel = { du: '2027-01-01', au: '2027-06-30', global: 20, tarifs: 5, parLigne: {}, manuel: {} };
  const { page, errors } = await openApp(browser, server.url, { base: s, config: { profil: 'Pierre' }, clock: '2026-12-14T10:00:00' });
  await page.locator('nav a[data-id=caf]').click();
  await page.locator('main select[name=vue]').selectOption('previsionnel');
  const main = page.locator('main');
  assert.equal(await main.locator('input[name=prev-au]').inputValue(), '2027-06-30');
  assert.equal(await main.locator('input[name=prev-global]').inputValue(), '20');
  assert.equal(await main.locator('input[name=prev-tarifs]').inputValue(), '5');
  assert.match(await main.innerText(), /Base : du 01\/01\/2026 au 30\/06\/2026/);
  assert.deepEqual(errors, []);
});
