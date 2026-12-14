// Prévisionnel CAF : période au choix, base = mêmes dates un an avant, croissance en % (globale ou par
// activité), chaque case d'heures modifiable à la main. Les réglages sont enregistrés pour tout le monde.
import { h, fill, toast, esc } from '../ui.js';
import { previsionnel, TRANCHES } from '../../src/core/caf.js';
import { dateFr, euro } from '../../src/core/format.js';
import { printDocument } from '../print.js';

const colonnes = (sec) => (sec.id === 'jeunes' ? [['J', 'Collégiens']] : TRANCHES);
const fmtH = (n) => `${String(n).replace('.', ',')} h`;
const nombre = (v) => { const n = Number(String(v).replace(',', '.').replace('%', '').trim()); return String(v).trim() === '' || !Number.isFinite(n) ? null : n; };

export function reglagesPrevisionnel(params, today) {
  const p = params.previsionnel || {};
  const an = Number(today.slice(0, 4)) + 1;
  return {
    du: p.du || `${an}-01-01`, au: p.au || `${an}-12-31`,
    global: p.global ?? 0, tarifs: p.tarifs ?? 0, parLigne: p.parLigne || {}, manuel: p.manuel || {},
  };
}

export function vuePrevisionnel(ctx, etats, today) {
  const box = h('div');
  let r = null;
  const regl = () => reglagesPrevisionnel(ctx.store.get().params, today);
  const enregistrer = async (chemin, valeur) => { await ctx.store.dispatch(['params', 'previsionnel', ...chemin], valeur); dessiner(); };
  const champ = (name, value, onValide, attrs = {}) => h('input', {
    type: 'text', inputmode: 'decimal', name, value: value ?? '', style: { width: '70px', textAlign: 'right' }, ...attrs,
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    onchange: (e) => onValide(e.target.value),
  });

  function tableau(sec) {
    const cols = colonnes(sec);
    const R = { style: { textAlign: 'right' } };
    return h('table', { class: 'grid' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Activité'), h('th', R, 'Croissance'), cols.map(([, l]) => h('th', R, `${l} (base → prévu)`)), h('th', R, 'Total base'), h('th', R, 'Total prévu'))),
      h('tbody', {},
        sec.lignes.map((l) => h('tr', {},
          h('td', {}, l.label),
          h('td', R, champ(`pc|${l.cle}`, l.propre ? l.pourcent : '', (v) => enregistrer(['parLigne', l.cle], nombre(v)), { placeholder: `${r.global}`, title: 'Vide : la croissance globale s\'applique' }), ' %'),
          cols.map(([t]) => {
            const c = l.tranches[t];
            return h('td', R, h('span', { class: 'muted' }, `${fmtH(c.base)} → `),
              champ(`prevu|${l.cle}|${t}`, c.prevu, (v) => enregistrer(['manuel', `${l.cle}|${t}`], nombre(v)), { class: c.manuel ? 'manuel' : '', title: c.manuel ? 'Corrigé à la main' : 'Calculé : base × croissance' }),
              c.manuel ? h('button', { class: 'small', title: 'Revenir au calcul automatique', onclick: () => enregistrer(['manuel', `${l.cle}|${t}`], null) }, '↺') : null);
          }),
          h('td', R, fmtH(l.total.base)), h('td', R, h('b', {}, fmtH(l.total.prevu))))),
        h('tr', { style: { fontWeight: '700', background: '#f8fafc' } }, h('td', {}, `Total ${sec.label.toLowerCase()}`), h('td'),
          cols.map(([t]) => h('td', R, `${fmtH(sec.tranches[t].base)} → ${fmtH(sec.tranches[t].prevu)}`)), h('td', R, fmtH(sec.total.base)), h('td', R, fmtH(sec.total.prevu)))));
  }

  function dessiner() {
    const g = regl();
    r = previsionnel(etats(), g, today);
    const couverts = r.base.couverts;
    const y0 = Number(r.base.du.slice(0, 4)), y1 = Number(r.base.au.slice(0, 4));
    const besoin = [];
    for (let y = y0 - 1; y <= y1; y++) {
      const debut = `${y}-09-01`, fin = `${y + 1}-08-31`;
      if (fin >= r.base.du && debut <= r.base.au && !couverts.includes(`${y}-${y + 1}`)) besoin.push(`${y}-${y + 1}`);
    }
    fill(box,
      h('section', { class: 'card', style: { marginBottom: '14px' } },
        h('h2', {}, 'Prévisionnel'),
        h('div', { class: 'tools', style: { flexWrap: 'wrap', gap: '10px' } },
          h('label', {}, 'Du ', h('input', { type: 'date', name: 'prev-du', value: g.du, onchange: (e) => e.target.value && enregistrer(['du'], e.target.value) })),
          h('label', {}, 'au ', h('input', { type: 'date', name: 'prev-au', value: g.au, onchange: (e) => e.target.value && enregistrer(['au'], e.target.value) })),
          h('label', {}, 'Croissance globale ', champ('prev-global', g.global, (v) => enregistrer(['global'], nombre(v) ?? 0)), ' %'),
          h('label', {}, 'Hausse des tarifs ', champ('prev-tarifs', g.tarifs, (v) => enregistrer(['tarifs'], nombre(v) ?? 0)), ' %')),
        h('p', { class: 'muted', style: { marginBottom: 0 } },
          `Base : du ${dateFr(r.base.du)} au ${dateFr(r.base.au)} (réalisé + inscrit + estimé). `,
          'Chaque activité prend sa propre croissance, ou la croissance globale si sa case est vide. Les heures prévues sont arrondies à l\'heure et se corrigent case par case (encadré orange = corrigé à la main, ↺ pour revenir au calcul). Réglages enregistrés pour tout le monde.'),
        besoin.length ? h('p', { class: 'error' }, `Années scolaires absentes de l'appli : ${besoin.join(', ')}. La base de ces mois-là est incomplète : corrigez les cases à la main si besoin.`) : null),
      r.sections.map((sec) => h('section', { class: 'card', style: { marginBottom: '14px' } }, h('h2', {}, sec.label),
        sec.lignes.length ? tableau(sec) : h('p', { class: 'muted' }, 'Aucune heure dans la base.'))),
      h('section', { class: 'card', style: { marginBottom: '14px' } }, h('h2', {}, `Total : ${fmtH(r.total.base)} → ${fmtH(r.total.prevu)}`),
        h('h3', {}, 'Financier — participations des familles'),
        h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', { style: { textAlign: 'right' } }, 'Facturé (base)'), h('th', { style: { textAlign: 'right' } }, 'Prévu'))),
          h('tbody', {}, r.recettes.filter((x) => x.base).map((x) => h('tr', {}, h('td', {}, x.label), h('td', { style: { textAlign: 'right' } }, euro(x.base)), h('td', { style: { textAlign: 'right' } }, h('b', {}, euro(x.prevu))))))),
        h('p', { class: 'muted' }, 'Prévu = facturé de la base × évolution des heures de la section × (1 + hausse des tarifs).')));
  }

  const csv = () => {
    const n = (x) => String(x).replace('.', ',');
    const lines = [`Prévisionnel CAF du ${dateFr(r.du)} au ${dateFr(r.au)} — base du ${dateFr(r.base.du)} au ${dateFr(r.base.au)}`, '',
      ['Section', 'Activité', 'Croissance %', 'Tranche', 'Heures base', 'Heures prévues', 'Corrigé à la main'].join(';')];
    for (const sec of r.sections) {
      for (const l of sec.lignes) for (const [t, tl] of colonnes(sec)) {
        const c = l.tranches[t];
        if (c.base || c.prevu) lines.push([sec.label, l.label, n(l.pourcent), tl, n(c.base), n(c.prevu), c.manuel ? 'oui' : ''].join(';'));
      }
      lines.push([sec.label, 'Total', '', '', n(sec.total.base), n(sec.total.prevu), ''].join(';'));
    }
    lines.push('', ['Participations des familles', 'Facturé (base)', 'Prévu'].join(';'));
    for (const x of r.recettes) lines.push([x.label, n(x.base), n(x.prevu)].join(';'));
    return `﻿${lines.join('\r\n')}`;
  };

  const printHtml = () => {
    const secs = r.sections.filter((s) => s.lignes.length).map((sec) => {
      const cols = colonnes(sec);
      const rows = sec.lignes.map((l) => `<tr><td>${esc(l.label)}</td><td class="right">${esc(String(l.pourcent))} %</td>${cols.map(([t]) => `<td class="right">${esc(fmtH(l.tranches[t].base))} → <b>${esc(fmtH(l.tranches[t].prevu))}</b>${l.tranches[t].manuel ? ' *' : ''}</td>`).join('')}<td class="right"><b>${esc(fmtH(l.total.prevu))}</b></td></tr>`).join('');
      return `<h3>${esc(sec.label)}</h3><table><thead><tr><th>Activité</th><th class="right">Croissance</th>${cols.map(([, l]) => `<th class="right">${esc(l)}</th>`).join('')}<th class="right">Total prévu</th></tr></thead><tbody>${rows}
        <tr><th>Total</th><th></th>${cols.map(([t]) => `<th class="right">${esc(fmtH(sec.tranches[t].prevu))}</th>`).join('')}<th class="right">${esc(fmtH(sec.total.prevu))}</th></tr></tbody></table>`;
    }).join('');
    const rec = r.recettes.filter((x) => x.base).map((x) => `<tr><td>${esc(x.label)}</td><td class="right">${esc(euro(x.base))}</td><td class="right"><b>${esc(euro(x.prevu))}</b></td></tr>`).join('');
    return printDocument('Prévisionnel CAF', `<section class="page"><p class="t">Prévisionnel CAF du ${esc(dateFr(r.du))} au ${esc(dateFr(r.au))}</p>
      <p class="n">Base : du ${esc(dateFr(r.base.du))} au ${esc(dateFr(r.base.au))} · croissance globale ${esc(String(r.global))} % · hausse des tarifs ${esc(String(r.tarifs))} % · * = corrigé à la main.</p>
      ${secs}<h3>Participations des familles</h3><table><thead><tr><th></th><th class="right">Facturé (base)</th><th class="right">Prévu</th></tr></thead><tbody>${rec}</tbody></table></section>`, 'h3{margin:14px 0 4px}');
  };

  const nomFichier = () => `Prévisionnel CAF ${r.du.slice(0, 4)}.csv`;
  dessiner();
  return { el: box, dessiner, csv, printHtml, nomFichier, toast };
}
