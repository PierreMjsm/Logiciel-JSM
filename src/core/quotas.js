// Quotas d'enfants par tranche d'âge et par période : on informe (case en rouge, alerte), on ne bloque jamais.
import { VACANCES, VACANCES_LABELS, groupAt, trimestreOf } from './calendar.js';

export const VALEURS_PRESENT = ['P', 'KT', 'C'];
const PAR_TRIMESTRE = ['pedibus', 'mercredi'];

// Lignes du tableau des quotas dans Paramètres : [clé, libellé].
export function lignesQuotas() {
  return [
    ...[1, 2, 3].map((n) => [`pedibus-T${n}`, `Pédibus — ${n === 1 ? '1er' : `${n}e`} trimestre`]),
    ...[1, 2, 3].map((n) => [`mercredi-T${n}`, `Mercredi — ${n === 1 ? '1er' : `${n}e`} trimestre`]),
    ...VACANCES.map((v) => [v, `Vacances ${VACANCES_LABELS[v] || v}`]),
    ['exceptionnel', 'Journées exceptionnelles'],
    ['ado', 'Soirées ADO'],
  ];
}

export function cleQuota(params, act, date) {
  if (PAR_TRIMESTRE.includes(act)) { const t = trimestreOf(params, date); return t ? `${act}-T${t}` : null; }
  return act;
}

// Quotas de la période de cette date (seulement les nombres > 0), ou null.
export function quotaDe(params, act, date) {
  const k = cleQuota(params, act, date);
  const q = k && (params.quotas || {})[k];
  if (!q) return null;
  const out = {};
  for (const [g, n] of Object.entries(q)) if (Number(n) > 0) out[g] = Number(n);
  return Object.keys(out).length ? out : null;
}

// Enfants présents ce jour-là (et ce créneau), par tranche d'âge à cette date, et au total.
export function comptesJour(state, act, date, slot = '') {
  const out = { total: 0 };
  const suffixe = `|${act}|${date}|${slot}`;
  for (const [k, v] of Object.entries(state.presences || {})) {
    if (!k.endsWith(suffixe) || !VALEURS_PRESENT.includes(v)) continue;
    const c = state.children[k.slice(0, k.length - suffixe.length)];
    if (!c) continue;
    const g = groupAt(c, date);
    out[g] = (out[g] || 0) + 1;
    out.total += 1;
  }
  const { total, ...groupes } = out;
  return { ...groupes, total };
}

export function etat(n, max) {
  if (!max) return '';
  return n > max ? 'depasse' : n === max ? 'atteint' : '';
}

// Quotas atteints ou dépassés sur les colonnes affichées : [{date, slot, groupe, n, max, etat}].
export function alertesQuota(state, act, cols) {
  const out = [];
  for (const { date, slot = '' } of cols) {
    const q = quotaDe(state.params, act, date);
    if (!q) continue;
    const n = comptesJour(state, act, date, slot);
    for (const [g, max] of Object.entries(q)) {
      const e = etat(n[g] || 0, max);
      if (e) out.push({ date, slot, groupe: g, n: n[g] || 0, max, etat: e });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.groupe === 'total') - (b.groupe === 'total'));
}

const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export function jourCourt(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${JOURS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function messageQuota(a) {
  const qui = a.groupe === 'total' ? 'au total' : `pour les ${a.groupe}`;
  return `Attention : quota ${a.etat === 'depasse' ? 'dépassé' : 'atteint'} ${qui} le ${jourCourt(a.date)}${a.slot ? ` ${a.slot === 'aprem' ? 'après-midi' : a.slot}` : ''} (${a.n}/${a.max}).`;
}
