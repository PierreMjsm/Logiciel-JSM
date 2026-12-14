// Listes papier du jour : aperçu, impression, PDF.
import { h, clear, fill, todayIso, toast, select, modal } from '../ui.js';
import { familyAccount, familyStatus, resteDuPoste } from '../../src/core/billing.js';
import { euro, round2 } from '../../src/core/format.js';
import { MODES, modeLabel } from './reglements.js';
import { encadrement, dailyLists, pdfFileName } from '../../src/core/lists.js';
import { addDays, dateFr, dayName } from '../../src/core/format.js';
import { jourSansWeekend } from '../../src/core/calendar.js';
import { VACANCES_LABELS } from '../../src/core/calendar.js';
import { printDocument, listPageHtml } from '../print.js';

const KIND_LABEL = { pedibus: 'Pédibus', kt: 'KT', pediMercredi: 'Pédibus mercredi', mercredi: 'Mercredi', vacances: 'Vacances', exceptionnel: 'Journée exceptionnelle', ado: 'Soirée ADO' };

export function render(root, ctx) {
  let date = ctx.params.date || jourSansWeekend(todayIso(), 1);
  const dateInput = h('input', { type: 'date', value: date, onchange: (e) => { if (e.target.value) { date = e.target.value; draw(); } } });
  const kinds = h('div', { class: 'tools' });
  const preview = h('div', { class: 'sheets' });
  // Tri des listes (âge, nom, école), retenu sur cet ordinateur.
  let tri = 'age';
  try { tri = localStorage.getItem('jsm.listes.tri') || 'age'; } catch { /* stockage indisponible */ }
  const triSelect = select([['age', 'Trier par âge'], ['nom', 'Trier par nom'], ['ecole', 'Trier par école']], tri, { name: 'tri', title: 'Ordre des enfants sur chaque liste', onchange: (e) => {
    tri = e.target.value;
    try { localStorage.setItem('jsm.listes.tri', tri); } catch { /* ignoré */ }
    draw();
  } });
  const summary = h('div', { class: 'muted', style: { margin: '8px 0' } });

  const families = (lists) => {
    const fam = new Map();
    for (const l of lists) {
      const k = l.kind === 'kt' ? 'pedibus' : l.kind;
      if (!fam.has(k)) fam.set(k, []);
      fam.get(k).push(l);
    }
    return fam;
  };
  const kindName = (k, lists) => (k === 'vacances' ? `Vacances ${VACANCES_LABELS[lists[0].periode] || ''}`.trim() : KIND_LABEL[k] || k);
  // Une case par liste, toutes cochées au départ (on repart de zéro à chaque changement de jour).
  const decoches = new Set();
  let jourAffiche = null;
  const cle = (l) => `${l.kind}|${l.title}`;
  const visible = () => dailyLists(ctx.store.get(), date, { tri }).filter((l) => !decoches.has(cle(l)));
  const VAC_POSTE = (l) => (l.kind === 'vacances' ? l.periode : l.kind === 'exceptionnel' ? 'exceptionnel' : null);

  // Paiement saisi depuis la liste (vacances, journées exceptionnelles) : visible dans l'appli seulement.
  function cellulePaiement(st, l, r) {
    const poste = VAC_POSTE(l);
    const reste = resteDuPoste(st, r.childId, poste, todayIso());
    const td = h('td', { class: 'paiement' });
    const montant = h('input', { type: 'number', step: '0.01', min: '0', name: 'montant', placeholder: reste ? String(reste).replace('.', ',') : '€', style: { width: '64px', padding: '2px 4px' },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); enregistrer(); } } });
    const mode = select(MODES, 'carte', { name: 'mode', style: { width: '84px', padding: '2px 4px' } });
    let enCours = false;
    async function enregistrer() {
      const m = round2(Number(String(montant.value).replace(',', '.')));
      if (!(m > 0) || enCours) return;
      enCours = true;
      const c = st.children[r.childId];
      await ctx.store.dispatch(['payments', ctx.store.newId('p')], {
        familyId: c.familyId, childId: r.childId, date: todayIso(), montant: m, mode: mode.value, numero: '', banque: '', nomCheque: '', commentaire: `Saisi sur la liste du ${dateFr(date)}`,
        affectations: [{ poste, montant: m, childId: r.childId }], moisEncaissement: null, remis: false, dateRemise: null,
      });
      toast(`Règlement enregistré : ${euro(m)} (${modeLabel(mode.value)}) pour ${r.prenom.replace(' *', '')}.`);
    }
    fill(td, h('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' } },
      h('span', { class: reste ? 'chip warn' : 'chip ok' }, reste ? `reste ${euro(reste)}` : '✓ réglé'),
      reste ? [montant, mode, h('button', { class: 'small', title: 'Enregistrer ce règlement (ou Entrée)', onclick: enregistrer }, 'OK')] : null));
    return td;
  }
  // Pédibus et mercredi : signe « impayé » si la famille doit de l'argent à ce jour (appli seulement).
  function signeImpaye(st, r, cache) {
    const c = st.children[r.childId];
    if (!c) return null;
    if (!cache.has(c.familyId)) cache.set(c.familyId, familyAccount(st, c.familyId, todayIso()));
    const acc = cache.get(c.familyId);
    if (familyStatus(acc.soldeMaintenant) !== 'Impayé') return null;
    const f = st.families[c.familyId] || {};
    return h('span', { class: 'chip ko impaye', style: { marginLeft: '6px', fontSize: '11px' }, title: `Famille ${f.nom || ''} : ${euro(-acc.soldeMaintenant)} dû à ce jour` }, 'impayé');
  }

  function draw() {
    if (jourAffiche !== date) { decoches.clear(); jourAffiche = date; }
    const st = ctx.store.get();
    const all = dailyLists(st, date, { tri });
    const fam = families(all);
    fill(kinds, [...fam.entries()].map(([k, lists]) => h('label', { class: 'chip', style: { padding: '4px 10px' } },
      h('input', { type: 'checkbox', checked: lists.some((l) => !decoches.has(cle(l))), onchange: (e) => { for (const l of lists) e.target.checked ? decoches.delete(cle(l)) : decoches.add(cle(l)); draw(); } }),
      ` ${kindName(k, lists)} (${lists.length} liste${lists.length > 1 ? 's' : ''})`)));
    const lists = visible();
    const total = lists.filter((l) => l.kind !== 'kt').reduce((n, l) => n + l.rows.length, 0);
    const enc = encadrement(st, date);
    fill(summary, all.length ? `${dayName(date)} ${dateFr(date)} · ${lists.length} liste(s) cochée(s) sur ${all.length} · ${total} présence(s)` : '',
      enc.length ? h('div', { class: 'encadrement' }, h('b', {}, 'Encadrement minimum : '), enc.map((x, i) => h('span', {}, i ? ' · ' : '',
        `${x.label} : ${x.moins6} moins de 6 ans, ${x.plus6} de 6 ans et plus → `, h('b', {}, `${x.animateurs} animateur${x.animateurs > 1 ? 's' : ''}`), ` (1/${x.taux[0]}, 1/${x.taux[1]})`))) : null);
    clear(preview);
    if (!all.length) {
      preview.appendChild(h('div', { class: 'card' }, h('p', {}, `Aucune liste pour le ${dayName(date)} ${dateFr(date)}.`),
        h('p', { class: 'muted' }, 'Il n\'y a pas d\'activité ce jour-là, ou aucun enfant n\'est encore noté « P ». Les présences se saisissent dans l\'écran Présences.')));
      return;
    }
    const cache = new Map();
    for (const l of all) {
      const coche = !decoches.has(cle(l));
      const poste = VAC_POSTE(l);
      const impayes = ['pedibus', 'kt', 'pediMercredi', 'mercredi'].includes(l.kind);
      preview.appendChild(h('div', { class: poste ? 'sheet avec-paiement' : 'sheet', style: { opacity: coche ? '' : '0.45' } },
        h('label', { class: 'imprimer', style: { float: 'right', fontSize: '13px' } },
          h('input', { type: 'checkbox', name: 'imprimer', checked: coche, onchange: (e) => { e.target.checked ? decoches.delete(cle(l)) : decoches.add(cle(l)); draw(); } }), ' Imprimer'),
        h('div', { class: 't' }, l.title),
        h('div', { class: 'd' }, dateFr(date)),
        h('div', {}, `Nb enfants : `, h('b', {}, l.rows.length)),
        h('table', {}, h('thead', {}, h('tr', {}, l.columns.flatMap((c) => (c === 'Prénom' && poste ? [h('th', {}, c), h('th', { title: 'N\'apparaît pas sur la liste imprimée' }, 'Paiement')] : [h('th', {}, c)])))),
          h('tbody', {}, l.rows.map((r) => h('tr', {}, l.columns.flatMap((c) => {
            const td = h('td', {}, c === '#' ? r.n : c === 'Nom' ? r.nom : c === 'Prénom' ? `${r.prenom}${r.kt ? ' ⛪' : ''}` : c === 'Âge' ? r.age : c === 'École' ? r.ecole : '');
            if (c === 'Prénom' && impayes) { const sg = signeImpaye(st, r, cache); if (sg) td.append(sg); }
            return c === 'Prénom' && poste ? [td, cellulePaiement(st, l, r)] : [td];
          })))))));
    }
  }

  // Avant d'imprimer ou d'enregistrer : rappel des listes cochées.
  async function confirmer(action) {
    const lists = visible();
    if (!lists.length) { toast('Aucune liste cochée.', 'warn'); return false; }
    return new Promise((resolve) => {
      modal(`${action} les ${lists.length} liste${lists.length > 1 ? 's' : ''} cochée${lists.length > 1 ? 's' : ''} ?`,
        h('div', {}, h('p', {}, `${action} les ${lists.length} liste${lists.length > 1 ? 's' : ''} cochée${lists.length > 1 ? 's' : ''} ?`),
          h('ul', { style: { maxHeight: '260px', overflowY: 'auto' } }, lists.map((l) => h('li', {}, `${l.title} (${l.rows.length})`))),
          h('p', { class: 'muted' }, 'Une page par liste, en recto seulement.')), [
          { label: 'Annuler', onClick: () => resolve(false) },
          { label: action, primary: true, onClick: () => resolve(true) },
        ]);
    });
  }

  function documentHtml() {
    const lists = visible();
    return printDocument(`Listes du ${dateFr(date)}`, lists.map((l) => listPageHtml(l, `${dayName(date)} ${dateFr(date)}`)).join(''));
  }
  function fileName() {
    const fam = families(visible());
    const keys = [...fam.keys()];
    return pdfFileName(date, keys.length === 1 ? kindName(keys[0], fam.get(keys[0])) : 'Listes');
  }

  root.append(
    h('header', { class: 'screen-head' }, h('h1', {}, 'Listes du jour'),
      h('div', { class: 'tools' },
        h('button', { title: 'Jour précédent', onclick: () => { date = jourSansWeekend(addDays(date, -1), -1); dateInput.value = date; draw(); } }, '◀'),
        dateInput,
        h('button', { title: 'Jour suivant', onclick: () => { date = jourSansWeekend(addDays(date, 1), 1); dateInput.value = date; draw(); } }, '▶'),
        h('button', { onclick: () => { date = jourSansWeekend(todayIso(), 1); dateInput.value = date; draw(); } }, 'Aujourd\'hui'),
        triSelect,
        h('button', { onclick: async () => { if (!(await confirmer('Imprimer'))) return; await ctx.bridge.print({ html: documentHtml() }); } }, 'Imprimer'),
        h('button', { class: 'primary', onclick: async () => {
          if (!(await confirmer('Enregistrer en PDF'))) return;
          const p = await ctx.bridge.printToPDF({ html: documentHtml(), fileName: fileName() });
          if (p) toast(`PDF enregistré : ${p}`);
        } }, 'Enregistrer en PDF'))),
    kinds, summary, preview);
  draw();
  ctx.subscribe(() => draw());
}
