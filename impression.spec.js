import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startServer, launch } from './harness.js';

const require = createRequire(import.meta.url);
const { PDFDocument } = require('pdf-lib');
let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.stop(); });

const liste = (n, cols = ['#', 'Nom', 'Prénom', 'Âge', 'Présent ?', 'Sortie ?']) => ({
  title: `LISTE DE TEST (${n})`, columns: cols,
  rows: Array.from({ length: n }, (_, i) => ({ n: i + 1, nom: `NOMDEFAMILLE${i}`, prenom: `Prénom${i}`, age: '7 ans', ecole: 'ROSALIE', kt: i % 9 === 0 })),
});

test('impression : chaque liste tient sur une seule page A4, même avec beaucoup d’enfants', async () => {
  const page = await browser.newPage();
  await page.goto(server.url);
  const tailles = [5, 20, 38, 53, 75, 110];
  const html = await page.evaluate(async (tailles) => {
    const { printDocument, listPageHtml } = await import('./print.js');
    const ls = tailles.map((n) => ({
      title: `LISTE DE TEST (${n})`, columns: ['#', 'Nom', 'Prénom', 'Âge', 'Présent ?', 'Sortie ?'],
      rows: Array.from({ length: n }, (_, i) => ({ n: i + 1, nom: `NOMDEFAMILLE${i}`, prenom: `Prénom${i}`, age: '7 ans', ecole: 'ROSALIE', kt: i % 9 === 0 })),
    }));
    return printDocument('Test', ls.map((l) => listPageHtml(l, 'jeudi 26/11/2026')).join(''));
  }, tailles);
  await page.setContent(html);
  const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
  assert.equal(pdf.getPageCount(), tailles.length, 'une page par liste, aucune liste sur deux pages');
  // Tous les enfants restent visibles (rien de coupé) et la police reste lisible.
  const mesures = await page.evaluate(() => [...document.querySelectorAll('section.page')].map((s) => ({
    lignes: s.querySelectorAll('tbody tr').length,
    police: Math.min(...[...s.querySelectorAll('tbody td')].map((td) => parseFloat(getComputedStyle(td).fontSize))),
  })));
  assert.deepEqual(mesures.map((m) => m.lignes), tailles);
  for (const m of mesures) assert.ok(m.police >= 8, `police lisible (${m.police}px pour ${m.lignes} lignes)`);
  assert.ok(liste);
  await page.close();
});
