// Gabarit HTML des documents imprimés (listes du jour, bordereaux, attestations).
import { esc } from './ui.js';

export const PRINT_CSS = `
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: Aptos, "Segoe UI", Arial, sans-serif; color: #000; margin: 0; }
  .page { page-break-after: always; }
  .page.liste { break-inside: avoid; }
  .page.liste td.box { width: auto; }
  .page:last-child { page-break-after: auto; }
  .t { font-size: 26px; font-weight: 800; margin: 0 0 2px; }
  .d { font-size: 22px; font-weight: 700; margin: 0 0 6px; }
  .n { font-size: 14px; margin: 0 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  th, td { border: 1px solid #555; padding: 4px 6px; text-align: left; height: 26px; }
  th { background: #e9edf2; }
  td.box { width: 70px; }
  td.num, th.num { width: 32px; text-align: center; }
  .foot { margin-top: 8px; font-size: 11px; color: #555; }
  .right { text-align: right; }
`;

export function printDocument(title, pagesHtml, extraCss = '') {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${PRINT_CSS}${extraCss}</style></head><body>${pagesHtml}</body></html>`;
}

// Une liste = une seule page A4, jamais deux : la hauteur des lignes et la police s'adaptent au nombre
// d'enfants ; au-delà de 48 enfants, le tableau passe sur deux colonnes côte à côte.
export const LISTE_DEUX_COLONNES = 48;
export function listPageHtml(list, dateLabel) {
  const cols = list.columns;
  const n = list.rows.length;
  const deux = n > LISTE_DEUX_COLONNES;
  const parCol = deux ? Math.ceil(n / 2) : n;
  const ligne = Math.min(7, 222 / (parCol + 1)); // mm : 273 mm utiles − titre et pied de page
  const police = Math.min(13.5, ligne * 0.55 * 3.78); // px
  const LARGEUR = { '#': 8, Nom: 0.38, 'Prénom': 0.24, 'Âge': 0.13, 'École': 0.18 }; // mm pour #, part de la largeur sinon
  const largeurTable = deux ? (186 - 4) / 2 : 186; // mm
  const pad = deux ? 3 : 6;
  const css = (px) => `height:${ligne.toFixed(2)}mm;font-size:${px.toFixed(1)}px;padding:0 ${pad}px;line-height:1.05;white-space:nowrap;overflow:hidden`;
  const style = `style="${css(police)}"`;
  // Un nom trop long pour sa colonne s'écrit un peu plus petit plutôt que d'être coupé.
  const ajuste = (txt, c) => {
    const largeur = LARGEUR[c] * largeurTable - (2 * pad) / 3.78; // mm
    const capacite = largeur / ((police / 3.78) * 0.6); // caractères
    const px = Math.max(6, police * Math.min(1, capacite / Math.max(1, String(txt).length)));
    return `style="${css(px)}"`;
  };
  const cell = (r, c) => {
    switch (c) {
      case '#': return `<td class="num" ${style}>${r.n}</td>`;
      case 'Nom': return `<td ${ajuste(r.nom, c)}>${esc(r.nom)}</td>`;
      case 'Prénom': { const t = `${r.prenom}${r.kt ? ' ⛪' : ''}`; return `<td ${ajuste(t, c)}>${esc(r.prenom)}${r.kt ? ' ⛪' : ''}</td>`; }
      case 'Âge': return `<td ${style}>${esc(r.age)}</td>`;
      case 'École': return `<td ${ajuste(r.ecole, c)}>${esc(r.ecole)}</td>`;
      default: return `<td class="box" ${style}></td>`;
    }
  };
  const colgroup = `<colgroup>${cols.map((c) => `<col${LARGEUR[c] ? ` style="width:${c === '#' ? `${LARGEUR[c]}mm` : `${LARGEUR[c] * 100}%`}"` : ''}>`).join('')}</colgroup>`;
  const tableau = (rows) => `<table style="table-layout:fixed">${colgroup}<thead><tr>${cols.map((c) => `<th class="${c === '#' ? 'num' : ''}" ${style}>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${cols.map((c) => cell(r, c)).join('')}</tr>`).join('')}</tbody></table>`;
  const corps = deux
    ? `<div style="display:flex;gap:4mm;align-items:flex-start"><div style="flex:1;min-width:0">${tableau(list.rows.slice(0, parCol))}</div><div style="flex:1;min-width:0">${tableau(list.rows.slice(parCol))}</div></div>`
    : tableau(list.rows);
  return `<section class="page liste">
    <div class="t">${esc(list.title)}</div>
    <div class="d">${esc(dateLabel)}</div>
    <div class="n">Nb enfants : <b>${n}</b></div>
    ${corps}
    <div class="foot">* PAI · ⛪ KT ce jour-là</div>
  </section>`;
}
