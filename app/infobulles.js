// Bulles d'aide : en laissant la souris sur un bouton, un onglet ou un menu,
// une petite bulle explique à quoi il sert.
// Ordre de recherche du texte : attribut data-aide, puis title (repris dans la bulle),
// puis le dictionnaire ci-dessous (d'abord « écran|libellé », puis « libellé » seul).

const CLE_REGLAGE = 'jsm.bulles';
const DELAI_MS = 450;

// Menu de gauche.
export const AIDE_MENU = {
  listes: 'Les listes à imprimer pour la journée choisie : Pédibus par école, mercredi, vacances, journées exceptionnelles, avec le taux d\'encadrement.',
  presences: 'La grille des présences par activité : cliquez sur une case pour noter présent, absent, KT…',
  enfants: 'Toutes les fiches enfants : coordonnées, groupe, inscriptions, documents, photo et P.A.I.',
  preinscriptions: 'Les inscriptions reçues sur Tally : à accepter (création ou mise à jour de la fiche) ou à refuser.',
  compta: 'Le compte de chaque famille : ce qui est dû, ce qui est réglé, le reste à payer, et les mails de rappel.',
  reglements: 'Tous les règlements reçus, le plan d\'encaissement des chèques, la remise en banque du mois et les totaux.',
  attestation: 'Attestations de présence, de paiement, et attestations annuelles (impôts, comité d\'entreprise).',
  trombi: 'Le trombinoscope des enfants et les fiches santé (P.A.I) à imprimer pour les animateurs.',
  mailings: 'La liste des adresses mail des familles, par activité ou tranche d\'âge, à copier dans votre messagerie.',
  caf: 'Les heures à déclarer à la CAF (périscolaire, extrascolaire, PS Jeunes), le réalisé, la prévision et le prévisionnel.',
  stats: 'Les chiffres de l\'année (effectifs, activités, compta) et le compte rendu à imprimer.',
  ado: 'Les soirées ADO des collégiens : dates et présences.',
  carte: 'Où habitent les familles, pour organiser les trajets ou les comparer par quartier.',
  parametres: 'Les réglages de l\'année : tarifs, dates des vacances, jours fériés, quotas, encadrement, fiches PDF, années précédentes.',
  historique: 'Qui a modifié quoi, et quand. Utile pour retrouver une saisie.',
  import: 'Reprendre les données des fichiers Excel ou ajouter des enfants depuis un fichier.',
};

// Boutons, onglets et menus déroulants. Libellés écrits en minuscules, sans « … » ni « + ».
export const AIDE = {
  // Partout
  'annuler': 'Fermer sans rien enregistrer.',
  'enregistrer': 'Enregistrer les modifications dans le dossier partagé (Katell et Lucas les verront).',
  'fermer': 'Fermer cette fenêtre.',
  '×': 'Fermer.',
  'imprimer': 'Ouvrir la fenêtre d\'impression de Windows.',
  'enregistrer en pdf': 'Créer un fichier PDF dans le dossier des PDF, sans imprimer.',
  'exporter (csv)': 'Créer un fichier CSV qui s\'ouvre dans Excel.',
  'retirer': 'Enlever cette ligne.',
  'voir': 'Afficher un aperçu en bas de la fenêtre.',
  'ok': 'Valider.',
  'valider': 'Valider.',
  'confirmer': 'Confirmer l\'opération.',
  'supprimer': 'Supprimer définitivement (une sauvegarde du jour reste dans « Sauvegardes »).',
  'suivant': 'Étape suivante.',
  'précédent': 'Étape précédente.',
  'ajouter': 'Ajouter.',
  'ajouter une ligne': 'Ajouter une ligne au tableau.',
  'ouvrir dans la messagerie': 'Ouvrir un mail prêt à envoyer dans votre messagerie : relisez-le avant d\'envoyer.',
  'changer de profil': 'Changer d\'utilisateur (Pierre, Katell, Lucas) : le nom apparaît dans l\'historique.',
  'revenir à l\'année en cours': 'Quitter la consultation de l\'année précédente et revenir à l\'année en cours.',
  'bulles d\'aide : oui': 'Cliquez pour ne plus afficher ces bulles d\'aide.',
  'bulles d\'aide : non': 'Cliquez pour réafficher les bulles d\'aide au survol des boutons.',

  // Listes du jour
  'listes|◀': 'Jour précédent (les week-ends sont sautés).',
  'listes|▶': 'Jour suivant (les week-ends sont sautés).',
  'listes|aujourd\'hui': 'Revenir aux listes d\'aujourd\'hui.',
  'listes|imprimer': 'Imprimer les listes cochées, une par page, en recto seul. Rien sur les paiements n\'apparaît sur papier.',
  'listes|enregistrer en pdf': 'Enregistrer les listes cochées en PDF dans le dossier des PDF.',
  'listes|ok': 'Enregistrer ce règlement (touche Entrée aussi).',
  'trier par âge': 'Ordre des enfants sur chaque liste.',
  'trier par nom': 'Ordre des enfants dans la grille.',
  'ado|aujourd\'hui': 'Faire défiler la grille jusqu\'à la date d\'aujourd\'hui.',
  'pédibus (par jour)': 'Le tarif qui change à une date donnée.',
  '1/8 et 1/12 (accueil de plus de 5 h consécutives)': 'Taux d\'encadrement du mercredi (un animateur pour 8 moins de 6 ans, pour 12 plus de 6 ans…), utilisé dans les listes du jour.',
  'tout le monde': 'Afficher seulement les modifications d\'une personne.',
  '— choisir un enfant —': 'L\'enfant concerné par l\'attestation.',
  'toutes les écoles': 'Afficher seulement les enfants d\'une école.',
  'tous les groupes': 'Afficher seulement les enfants d\'un groupe.',
  'toutes les activités': 'Afficher seulement les enfants inscrits à une activité.',
  'tous les modes': 'Afficher seulement un mode de paiement.',
  'toutes les tranches d\'âge': 'Limiter la liste à une tranche d\'âge.',
  'tous les enfants inscrits ou venus cette année': 'Limiter la liste aux familles d\'une activité.',

  // Présences
  'presences|aujourd\'hui': 'Faire défiler la grille jusqu\'à la colonne d\'aujourd\'hui.',
  'ajouter une date': 'Ajouter une date à cette activité (journée exceptionnelle, soirée ADO).',
  'remplir d\'après les jours habituels': 'Cocher automatiquement les enfants selon leurs jours habituels (planning de leur fiche).',
  'inscrire des enfants': 'Ajouter des enfants à cette activité.',
  'nouvel enfant': 'Créer une nouvelle fiche enfant (et sa famille si besoin).',
  'retirer de l\'activité': 'Enlever l\'inscription de l\'enfant à cette activité (les présences déjà notées restent).',
  'inscrire': 'Inscrire les enfants cochés.',
  'remplir': 'Appliquer le remplissage.',

  // Enfants
  'mails dossiers incomplets': 'Préparer un mail par famille dont il manque des documents. Vous relisez et envoyez vous-même.',
  'passage de groupe': 'Changer le groupe des enfants cochés à partir d\'une date (ex. passage en 4-5 ans).',
  'ajouter un changement de groupe (ex. passage en 4-5 ans pour l\'été)': 'Le nouveau groupe s\'appliquera à partir de la date choisie ; avant, l\'ancien reste valable.',
  'fiche': 'Les informations de l\'enfant.',
  'p.a.i': 'Projet d\'accueil individualisé : traitement, fiche de suivi, date de validité et rappel.',
  'p.a.i *': 'Cet enfant a un P.A.I : traitement, fiche de suivi, date de validité et rappel.',
  'ajouter une photo': 'Choisir une photo d\'identité, rangée dans le dossier de l\'enfant.',
  'changer la photo': 'Remplacer la photo d\'identité de l\'enfant.',
  'ouvrir la fiche de suivi': 'Ouvrir la fiche de suivi du P.A.I rangée dans le dossier de l\'enfant.',
  'joindre la fiche de suivi': 'Choisir le fichier de la fiche de suivi P.A.I ; il est copié dans le dossier de l\'enfant.',
  'dossier': 'Ouvrir le dossier de l\'enfant (photo, fiches, documents).',
  'fiche pdf': 'Créer la fiche d\'inscription PDF remplie avec les informations de l\'enfant.',
  'marquer « plus présent »': 'L\'enfant ne vient plus : il disparaît des listes, mais son historique et sa compta restent.',
  'déplacer les règlements': 'Rattacher aussi les règlements de l\'enfant à sa nouvelle famille.',
  'nouvelle famille': 'Créer une nouvelle famille pour cet enfant.',
  'voir la fiche': 'Ouvrir la fiche de l\'enfant.',
  'ouvrir la fiche': 'Ouvrir la fiche.',
  'enregistrer et nouveau': 'Enregistrer, puis ouvrir une fiche vide pour saisir l\'enfant suivant.',

  // Pré-inscriptions
  'connexion tally': 'Lire les inscriptions directement chez Tally avec une clé API (le plus simple, sans export à faire).',
  'choisir le dossier des exports tally': 'Choisir le dossier où vous enregistrez les exports CSV de Tally.',
  'changer de dossier': 'Choisir un autre dossier d\'exports Tally.',
  'choisir le dossier': 'Choisir le dossier.',
  'relire': 'Relire les inscriptions Tally pour voir les nouvelles.',
  'accepter': 'Créer ou mettre à jour la fiche de l\'enfant et de sa famille avec cette inscription.',
  'refuser': 'Doublon, test ou inscription non retenue : rien n\'est créé, la ligne est masquée.',
  'ouvrir tally': 'Ouvrir le site Tally dans votre navigateur.',
  'tester': 'Vérifier que la clé API Tally fonctionne.',
  'pas encore': 'Ne rien marquer pour l\'instant.',
  'oui, marquer imprimées': 'Noter ces fiches comme imprimées : elles ne seront plus proposées.',

  // Compta familles
  'nouveau règlement': 'Saisir un règlement reçu (chèque, espèces, carte, virement).',
  'règlement': 'Saisir un règlement pour cet enfant et ce poste, montant déjà rempli.',
  'ajouter un règlement (formulaire complet)': 'Saisir un règlement de cette famille, réparti sur plusieurs enfants ou postes si besoin.',
  'formulaire complet': 'Ouvrir le formulaire complet du règlement (répartition, banque, date d\'encaissement).',
  'copier le récapitulatif': 'Copier le détail du compte de la famille, à coller dans un mail.',
  'préparer les mails des impayés': 'Préparer un mail par famille qui doit de l\'argent. Vous relisez et envoyez vous-même.',
  'compta|fiche': 'Ouvrir le compte de la famille.',

  // Règlements & banque
  'tous les règlements': 'La liste de tous les règlements reçus, avec filtres par mode et par mois.',
  'plan d\'encaissement': 'Les mois où chaque chèque doit être encaissé, famille par famille.',
  'remise du mois': 'Les chèques à déposer à la banque ce mois-ci, avec le bordereau.',
  'totaux par mois': 'Les sommes reçues chaque mois, par mode de paiement.',
  'imprimer le bordereau': 'Imprimer le bordereau de remise de chèques pour la banque.',
  'marquer remis': 'Noter les chèques de la liste comme déposés à la banque aujourd\'hui.',
  'répartir automatiquement sur ce qui reste dû': 'Répartir le montant sur les postes encore à payer de la famille, dans l\'ordre.',

  // Attestations
  'attestation de présence': 'Attestation des jours de présence d\'un enfant sur une période.',
  'attestation de paiement': 'Attestation des sommes payées pour un enfant, avec les lignes à cocher.',
  'attestations annuelles': 'Une attestation par famille pour l\'année : impôts (enfants de moins de 6 ans) ou paiement.',
  'pdf': 'Créer le PDF de cette attestation dans le dossier « Attestations ».',
  'mail': 'Ouvrir un mail à la famille : joignez-y le PDF avant de l\'envoyer.',

  // Trombinoscope
  'trombinoscope': 'Les photos des enfants par groupe, à imprimer.',
  'fiches santé (pai)': 'Les fiches santé des enfants avec un P.A.I, à imprimer pour les animateurs.',

  // Mailings
  'copier les adresses': 'Copier toutes les adresses de la liste, à coller dans le champ « Cci » de votre mail.',

  // CAF
  'caf|imprimer': 'Imprimer le tableau affiché.',
  'exporter pour excel (csv)': 'Créer un fichier CSV du tableau affiché, à ouvrir dans Excel.',
  '↺': 'Revenir au calcul automatique (annule votre chiffre tapé à la main).',

  // Statistiques
  'imprimer le compte rendu de l\'année': 'Effectifs, activités, heures CAF et compta de l\'année, sur 2 pages.',
  'exporter tout pour excel (csv)': 'Créer un fichier CSV par tableau, à ouvrir dans Excel.',

  // Carte
  'voir sur la carte': 'Ouvrir l\'adresse dans le plan, dans votre navigateur.',

  // Paramètres
  'réglages': 'Tarifs, dates, jours fériés, quotas, encadrement, dossiers.',
  'règles de fonctionnement': 'Comment l\'appli compte et facture : à lire en cas de doute, ou à imprimer.',
  'fiches pdf': 'Les modèles de fiches PDF à remplir automatiquement (fiche d\'inscription…).',
  'sauvegardes': 'Les copies quotidiennes des données (60 jours), avec un aperçu et le retour à l\'une d\'elles.',
  'réessayer': 'Chercher à nouveau le dossier partagé (par exemple une fois OneDrive relancé).',
  'rechoisir le dossier jsm': 'Choisir le dossier JSM s\'il a été renommé ou déplacé.',
  'années précédentes': 'Consulter une année passée en lecture seule.',
  'ajouter une fiche (pdf)': 'Ajouter un modèle de fiche PDF à remplir automatiquement.',
  'champs': 'Choisir quelle information de l\'enfant va dans chaque case du PDF.',
  'aperçu avec les noms': 'Voir le PDF avec le nom de chaque case, pour vérifier la correspondance.',
  'aperçu avec un enfant': 'Voir le PDF rempli avec un enfant au choix.',
  'changer': 'Choisir un autre dossier.',
  'changer le dossier des pdf': 'Choisir où sont enregistrés les PDF créés par l\'appli.',
  'changer le dossier partagé': 'Choisir un autre dossier JSM sur le drive (Katell, Lucas et vous devez avoir le même).',
  'préparer la nouvelle année': 'Créer le dossier de l\'année suivante (l\'année actuelle reste consultable).',
  'nouvelle année': 'Assistant : tarifs, dates des vacances, jours fériés, puis création de l\'année suivante.',
  'appliquer': 'Appliquer ce changement.',

  // Import
  'choisir les fichiers excel': 'Choisir les fichiers Excel de l\'année à reprendre (Contact, présences, banque…).',
  'remplacer les données par cet import': 'Attention : remplace toutes les données de l\'appli par celles des fichiers choisis.',
  'enregistrer le modèle excel': 'Enregistrer un fichier Excel vide à remplir avec de nouveaux enfants.',
  'choisir le fichier des enfants (excel ou csv)': 'Ajouter des enfants à partir d\'un fichier Excel ou CSV, sans toucher aux autres données.',
  'importer mes fichiers excel': 'Reprendre les données des fichiers Excel de l\'année.',
  'choisir le dossier jsm sur le drive': 'Choisir le dossier JSM partagé sur OneDrive ou Google Drive.',
};

// Menus déroulants repérés par leur nom (« écran|nom » d'abord, puis « nom »).
const AIDE_NOMS = {
  'presences|tri': 'Trimestre affiché dans la grille (Pédibus et mercredis sont facturés par trimestre).',
  'attestation|annee': 'Année civile des attestations (janvier à décembre).',
  'attestation|mode': 'Type d\'attestation : frais de garde pour les impôts (moins de 6 ans) ou paiement de l\'année.',
  'caf|annee': 'Année civile déclarée à la CAF (janvier à décembre, à cheval sur deux années scolaires).',
  'caf|vue': 'Réalisé à ce jour, prévision de l\'année, ou prévisionnel avec vos pourcentages de croissance.',
  'mode': 'Mode de paiement.',
  'ch-cle': 'Le tarif qui change à une date donnée.',
  'enfant': 'L\'enfant utilisé pour l\'aperçu.',
};

// Éléments repérés autrement que par leur libellé (cases, menus déroulants…).
const AIDE_SELECTEURS = [
  ['input[name="imprimer"]', 'Cochée : cette liste sera imprimée. Décochez pour la sauter.'],
  ['nav .brand', 'JSM Gestion, le logiciel des Jeunes de Saint-Médard.'],
  ['select[name="activity"]', 'Choisir l\'activité à afficher dans la grille.'],
  ['select[name="statut"]', 'Afficher seulement les familles impayées, en trop-perçu ou à jour.'],
  ['select[name="adh"]', 'Filtrer selon que l\'adhésion est réglée ou non.'],
  ['select[name="dossier"]', 'Filtrer selon que le dossier (fiche, vaccins…) est complet ou non.'],
  ['input[name="montant"]', 'Montant reçu ; touche Entrée pour enregistrer.'],
  ['input[type="search"]', 'Taper un nom pour filtrer la liste.'],
  ['input[type="date"]', 'Choisir une date.'],
  ['#status .version', 'Version du logiciel installée sur ce poste.'],
];

// Libellés qui changent (nombre, année…) : repérés par leur début.
const DEBUTS = [
  ['consulter ', 'Ouvrir cette année passée en lecture seule : listes, compta, CAF et compte rendu visibles, rien ne peut être modifié.'],
  ['ajouter les ', 'Ajouter ces enfants à la base, sans toucher aux autres données.'],
  ['imprimer toutes', 'Imprimer toutes les attestations de la liste.'],
  ['enregistrer toutes en pdf', 'Créer un PDF par famille dans le dossier « Attestations AAAA ».'],
  ['imprimer les fiches pas encore imprimées', 'Imprimer les fiches d\'inscription PDF des enfants acceptés depuis la dernière impression.'],
];

const norm = (s) => String(s || '')
  .replace(/\s+/g, ' ')
  .replace(/\(\d+\)/g, '')
  .replace(/[…▾▴]|\.\.\./g, '')
  .replace(/^\s*[+✓]\s*/, '')
  .trim()
  .toLowerCase();

const ecran = () => (location.hash || '').slice(1);

// Texte de la bulle pour un élément (ou '' s'il n'y en a pas).
export function texteAide(el) {
  if (!el || !el.getAttribute) return '';
  if (el.dataset && el.dataset.aide) return el.dataset.aide;
  const titre = el.getAttribute('title');
  if (titre) return titre;
  if (el.closest && el.closest('nav') && el.dataset && el.dataset.id && AIDE_MENU[el.dataset.id]) return AIDE_MENU[el.dataset.id];
  const nom = el.getAttribute('name');
  if (nom && (AIDE_NOMS[`${ecran()}|${nom}`] || AIDE_NOMS[nom])) return AIDE_NOMS[`${ecran()}|${nom}`] || AIDE_NOMS[nom];
  for (const [sel, txt] of AIDE_SELECTEURS) if (el.matches && el.matches(sel)) return txt;
  const lib = norm(el.tagName === 'SELECT' ? (el.options[0] && el.options[0].text) : el.textContent);
  if (!lib) return '';
  const e = ecran();
  if (AIDE[`${e}|${lib}`] || AIDE[lib]) return AIDE[`${e}|${lib}`] || AIDE[lib];
  const debut = DEBUTS.find(([d]) => lib.startsWith(d));
  return debut ? debut[1] : '';
}

export const bullesActives = () => { try { return localStorage.getItem(CLE_REGLAGE) !== 'non'; } catch { return true; } };
export function activerBulles(oui) { try { localStorage.setItem(CLE_REGLAGE, oui ? 'oui' : 'non'); } catch { /* stockage indisponible */ } }

const CIBLES = 'button, a, select, input[type="checkbox"], input[type="date"], input[type="search"], input[name="montant"], [data-aide], [title], nav .brand, #status .version';

let bulle = null;
let timer = null;
let cible = null;

function cacher() {
  clearTimeout(timer);
  timer = null;
  cible = null;
  if (bulle) bulle.style.display = 'none';
}

function montrer(el, txt) {
  if (!bulle) {
    bulle = document.createElement('div');
    bulle.className = 'infobulle';
    bulle.setAttribute('role', 'tooltip');
    document.body.appendChild(bulle);
  }
  bulle.textContent = txt;
  bulle.style.display = 'block';
  bulle.style.left = '0px';
  bulle.style.top = '0px';
  const r = el.getBoundingClientRect();
  const b = bulle.getBoundingClientRect();
  const marge = 8;
  let left = r.left + r.width / 2 - b.width / 2;
  left = Math.max(marge, Math.min(left, window.innerWidth - b.width - marge));
  let top = r.bottom + 8;
  bulle.classList.remove('au-dessus');
  if (top + b.height > window.innerHeight - marge) { top = r.top - b.height - 8; bulle.classList.add('au-dessus'); }
  if (el.closest('nav')) { left = r.right + 10; top = r.top + r.height / 2 - b.height / 2; }
  bulle.style.left = `${Math.round(left)}px`;
  bulle.style.top = `${Math.round(Math.max(marge, top))}px`;
}

export function demarrerInfobulles(doc = document) {
  doc.addEventListener('mouseover', (e) => {
    if (!bullesActives()) return;
    const el = e.target.closest && e.target.closest(CIBLES);
    if (!el || el === cible) return;
    if (el.closest('.infobulle')) return;
    // Le title natif ferait une deuxième bulle : on le garde dans data-aide.
    const titre = el.getAttribute('title');
    if (titre) { el.dataset.aide = titre; el.removeAttribute('title'); }
    const txt = texteAide(el);
    cacher();
    if (!txt) return;
    cible = el;
    timer = setTimeout(() => { if (cible === el && el.isConnected) montrer(el, txt); }, DELAI_MS);
  });
  doc.addEventListener('mouseout', (e) => {
    if (!cible) return;
    if (e.relatedTarget && cible.contains(e.relatedTarget)) return;
    cacher();
  });
  for (const ev of ['mousedown', 'keydown', 'wheel']) doc.addEventListener(ev, cacher, true);
  window.addEventListener('blur', cacher);
}
