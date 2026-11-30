// Rappel des PAI à renouveler : bandeau en haut de l'appli et notification Windows (une fois par jour).
import { h, fill, todayIso } from './ui.js';
import { paiAlertes, libelleAlerte, texteAlertesPai, resumePai } from '../src/core/pai.js';
import { openChild } from './screens/enfants.js';

const CLE = 'jsm.pai.notifie';

export function demarrerRappelPai({ store, bridge, ctx, avant }) {
  const banner = h('div', { id: 'pai-banner', class: 'pai-banner', style: { display: 'none' } });
  avant.before(banner);
  let ferme = '';
  let ouvert = false;
  const maj = () => {
    if (store.getConsultation && store.getConsultation()) return;
    const today = todayIso();
    const alertes = paiAlertes(store.get(), today);
    const sig = alertes.map((a) => `${a.childId}:${a.etat}:${a.fin}`).join('|');
    if (!alertes.length || ferme === sig) { banner.style.display = 'none'; return; }
    banner.style.display = '';
    const r = resumePai(alertes);
    const parts = [
      r.expire ? `${r.expire} expiré${r.expire > 1 ? 's' : ''}` : '',
      r.bientot ? `${r.bientot} à renouveler bientôt` : '',
      r.sansDate ? `${r.sansDate} sans date de validité` : '',
    ].filter(Boolean).join(' · ');
    fill(banner,
      h('div', { class: 'pai-ligne' },
        h('b', {}, `⚠ PAI à vérifier : ${parts}`),
        h('button', { class: 'link', onclick: () => { ouvert = !ouvert; maj(); } }, ouvert ? 'Masquer la liste ▴' : 'Voir la liste ▾'),
        h('button', { class: 'icon', title: 'Masquer jusqu\'au prochain changement', style: { marginLeft: 'auto' }, onclick: () => { ferme = sig; banner.style.display = 'none'; } }, '×')),
      ouvert ? h('div', { class: 'pai-liste' }, alertes.map((a, i) => [i ? ' · ' : '',
        h('button', { class: 'link', title: 'Ouvrir l\'onglet P.A.I de l\'enfant', onclick: () => openChild(ctx(), a.childId, { onglet: 'pai' }) }, a.nom), ` : ${libelleAlerte(a)}`])) : null);
    if (!r.aNotifier.length) return;
    let deja = '';
    try { deja = localStorage.getItem(CLE) || ''; } catch { /* stockage indisponible */ }
    if (deja !== today && bridge.notifier) {
      try { localStorage.setItem(CLE, today); } catch { /* idem */ }
      bridge.notifier(texteAlertesPai(r.aNotifier)).catch(() => {});
    }
  };
  let timer = null;
  store.subscribe(() => { clearTimeout(timer); timer = setTimeout(maj, 300); });
  setInterval(maj, 60 * 60 * 1000); // l'appli peut rester ouverte plusieurs jours
  maj();
}
