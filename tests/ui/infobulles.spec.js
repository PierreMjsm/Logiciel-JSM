// Bulles d'aide au survol des boutons, onglets et menus.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, openApp } from './harness.js';
import { miniState } from '../core/fixtures/mini-state.js';

const ECRANS = ['listes', 'presences', 'enfants', 'preinscriptions', 'compta', 'reglements', 'attestation', 'trombi', 'mailings', 'caf', 'stats', 'ado', 'carte', 'parametres', 'historique', 'import'];

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });

const bulle = (page) => page.locator('.infobulle');

test('survol du menu : une bulle explique l\'écran, et disparaît en quittant', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' } });
  await page.locator('nav a[data-id="caf"]').hover();
  await bulle(page).waitFor({ state: 'visible' });
  assert.match(await bulle(page).innerText(), /heures à déclarer à la CAF/);
  await page.mouse.move(700, 600);
  await bulle(page).waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
});

test('un bouton avec une aide écrite affiche la bulle, sans la bulle Windows en double', async () => {
  const { page } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' } });
  await page.locator('nav a[data-id="listes"]').click();
  const precedent = page.getByRole('button', { name: '◀' });
  await precedent.hover();
  await bulle(page).waitFor({ state: 'visible' });
  assert.match(await bulle(page).innerText(), /Jour précédent/);
  assert.equal(await precedent.getAttribute('title'), null);
  await page.getByRole('button', { name: 'Imprimer', exact: true }).hover();
  await page.waitForFunction(() => /recto seul/.test(document.querySelector('.infobulle').textContent));
});

test('« Bulles d\'aide : non » dans la barre du bas les coupe, et le choix est gardé', async () => {
  const { page } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' } });
  await page.locator('#bulles-toggle').click();
  await page.locator('#bulles-toggle', { hasText: 'non' }).waitFor();
  await page.locator('nav a[data-id="compta"]').hover();
  await page.waitForTimeout(800);
  assert.equal(await bulle(page).isVisible(), false);
  await page.reload();
  await page.locator('#bulles-toggle', { hasText: 'non' }).waitFor();
  await page.locator('#bulles-toggle').click();
  await page.locator('nav a[data-id="compta"]').hover();
  await bulle(page).waitFor({ state: 'visible' });
});

test('chaque bouton, onglet et menu de chaque écran a une bulle d\'aide', { timeout: 120000 }, async () => {
  const { page, errors } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' } });
  const manquants = [];
  for (const id of ECRANS) {
    await page.locator(`nav a[data-id="${id}"]`).click();
    await page.waitForFunction(() => !document.querySelector('#main .loading'));
    const sans = await page.evaluate(async () => {
      const { texteAide } = await import('./infobulles.js');
      return [...document.querySelectorAll('#main button, nav a, #status button, #main select')]
        .filter((el) => el.offsetParent !== null)
        .filter((el) => !el.closest('td.c, .pgrid tbody'))
        .filter((el) => !texteAide(el))
        .map((el) => (el.tagName === 'SELECT' ? `select:${el.options[0]?.text}` : el.textContent.trim()));
    });
    for (const s of sans) manquants.push(`${id} › ${s}`);
  }
  assert.deepEqual(manquants, []);
  assert.deepEqual(errors, []);
});
