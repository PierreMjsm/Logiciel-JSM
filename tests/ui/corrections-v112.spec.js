// Corrections de l'audit du 22/12/2026 (v1.12.0).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, openApp } from './harness.js';
import { miniState } from '../core/fixtures/mini-state.js';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });

const remote = (path, value) => [{ t: new Date().toISOString(), by: 'Katell', dev: 'K', seq: 1, path, value }];

test('deux personnes sur la même fiche enfant : le changement de Katell n\'est pas effacé', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' } });
  await page.locator('nav').getByText('Enfants', { exact: true }).click();
  await page.locator('main tbody tr', { hasText: 'LOUISE' }).click();
  await page.locator('.modal').waitFor();
  // Pendant que Pierre a la fiche ouverte, Katell change l'école et le téléphone de la famille.
  await page.evaluate((o) => window.__pushRemote(o), [...remote(['children', 'c1', 'ecole'], 'BUFFON'), ...remote(['families', 'f1', 'telPapa'], '0600000009')]);
  await page.locator('.modal input[name="prenom"]').fill('LOUISA');
  await page.locator('.modal').getByRole('button', { name: 'Enregistrer' }).click();
  await page.locator('.modal').waitFor({ state: 'detached' });
  const ops = await page.evaluate(() => window.__appended.map((o) => [o.path.join('.'), o.value]));
  assert.deepEqual(ops, [['children.c1.prenom', 'LOUISA']]);
  assert.deepEqual(errors, []);
});

test('dossier partagé introuvable : message clair, pas de « dossier vide » ni d\'année vide proposée', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' }, win: { __dossierIntrouvable: 'C:/Users/pierr/OneDrive/JSM' } });
  await page.getByRole('heading', { name: 'Dossier partagé introuvable' }).waitFor();
  const texte = await page.locator('body').innerText();
  assert.match(texte, /C:\/Users\/pierr\/OneDrive\/JSM/);
  assert.doesNotMatch(texte, /année vide|Importer mes fichiers/);
  await page.evaluate(() => { window.__dossierIntrouvable = null; });
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await page.locator('nav a[data-id="listes"]').waitFor();
  assert.deepEqual(errors, []);
});

test('Paramètres › Sauvegardes : aperçu comparé à aujourd\'hui, puis retour après confirmation', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' }, win: {
    __sauvegardes: [{ fichier: 'JSM-2026-12-20.json', date: '2026-12-20', taille: 40960 }, { fichier: 'JSM-2026-12-19.json', date: '2026-12-19', taille: 512 }],
    __apercus: { 'JSM-2026-12-20.json': { annee: '2026-2027', enfants: 3, familles: 2, presences: 120, reglements: 9 } },
  } });
  await page.locator('nav a[data-id="parametres"]').click();
  await page.getByRole('button', { name: 'Sauvegardes', exact: true }).click();
  await page.locator('tr[data-fichier="JSM-2026-12-20.json"]').getByRole('button', { name: 'Aperçu' }).click();
  await page.getByText('Sauvegarde du 20/12/2026').waitFor();
  assert.match(await page.locator('main').innerText(), /Présences\s+120\s+0/);
  await page.locator('tr[data-fichier="JSM-2026-12-19.json"]').getByRole('button', { name: 'Aperçu' }).click();
  await page.getByText(/illisible/).first().waitFor();
  await page.locator('tr[data-fichier="JSM-2026-12-20.json"]').getByRole('button', { name: 'Revenir à cette sauvegarde' }).click();
  await page.locator('.modal').getByText(/Prévenez-les/).waitFor();
  await page.locator('.modal').getByRole('button', { name: 'Annuler' }).click();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('__restauree')), null, 'Annuler ne restaure rien');
  await page.locator('tr[data-fichier="JSM-2026-12-20.json"]').getByRole('button', { name: 'Revenir à cette sauvegarde' }).click();
  await page.locator('.modal').getByRole('button', { name: 'Revenir à cette sauvegarde' }).click();
  await page.waitForFunction(() => sessionStorage.getItem('__restauree') === 'JSM-2026-12-20.json');
  assert.deepEqual(errors, []);
});

test('un clic à côté d\'une fenêtre en cours de saisie ne la ferme plus', async () => {
  const { page } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' } });
  await page.locator('nav a[data-id="reglements"]').click();
  await page.getByRole('button', { name: 'Nouveau règlement' }).click();
  await page.locator('.modal input[name="montant"]').fill('20');
  await page.mouse.click(5, 5);
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.modal').count(), 1);
  assert.equal(await page.locator('.modal input[name="montant"]').inputValue(), '20');
  await page.locator('.modal-head button').click();
  assert.equal(await page.locator('.modal').count(), 0, 'la croix ferme toujours');
});

test('écran de 1366 pixels : Enfants, Statistiques et Paramètres tiennent en largeur, libellés entiers', async () => {
  const { page, errors } = await openApp(browser, server.url, { base: miniState(), config: { profil: 'Pierre' }, viewport: { width: 1366, height: 768 } });
  for (const id of ['enfants', 'stats', 'parametres']) {
    await page.locator(`nav a[data-id="${id}"]`).click();
    await page.waitForFunction(() => !document.querySelector('#main .loading'));
    const r = await page.evaluate(() => {
      const m = document.querySelector('#main');
      const coupes = [...m.querySelectorAll('.field .lbl, button, h1')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim());
      return { deborde: m.scrollWidth > m.clientWidth + 2, coupes };
    });
    assert.deepEqual(r, { deborde: false, coupes: [] }, id);
  }
  assert.deepEqual(errors, []);
});
