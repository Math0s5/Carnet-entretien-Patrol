/* ============================================================
   donnees.js : listes, calculs et base de données locale (IndexedDB)
   ============================================================ */
'use strict';

const VERSION_APP = '1.1.0';

const CATEGORIES = [
  { id: 'vidange', nom: 'Vidange moteur', nature: 'entretien' },
  { id: 'filtres', nom: 'Filtres', nature: 'entretien' },
  { id: 'distribution', nom: 'Distribution', nature: 'entretien' },
  { id: 'embrayage', nom: 'Embrayage', nature: 'reparation' },
  { id: 'freinage', nom: 'Freinage', nature: 'reparation' },
  { id: 'suspension', nom: 'Suspension', nature: 'reparation' },
  { id: 'transmission', nom: 'Transmission', nature: 'reparation' },
  { id: 'ponts', nom: 'Ponts et différentiels', nature: 'entretien' },
  { id: 'boite', nom: 'Boîte de vitesses', nature: 'reparation' },
  { id: 'refroidissement', nom: 'Refroidissement', nature: 'reparation' },
  { id: 'moteur', nom: 'Turbo et moteur', nature: 'reparation' },
  { id: 'electricite', nom: 'Électricité', nature: 'reparation' },
  { id: 'pneumatiques', nom: 'Pneumatiques', nature: 'entretien' },
  { id: 'carrosserie', nom: 'Carrosserie', nature: 'reparation' },
  { id: 'general', nom: 'Entretien général', nature: 'entretien' },
  { id: 'autre', nom: 'Autre', nature: 'reparation' }
];

const TYPES_DOC = [
  { id: 'facture', nom: 'Facture' },
  { id: 'devis', nom: 'Devis' },
  { id: 'facture-pieces', nom: 'Facture de pièces' },
  { id: 'photo-avant', nom: 'Photo avant' },
  { id: 'photo-apres', nom: 'Photo après' },
  { id: 'photo-reparation', nom: 'Photo de réparation' },
  { id: 'technique', nom: 'Document technique' },
  { id: 'compte-rendu', nom: 'Compte rendu PDF' }
];

/* Valeurs Nissan : manuel d'atelier Patrol GR Y61 1998 (SM8E-0Y61E0E), section MA, pages MA-4 à MA-8,
   colonne « moins de 30 000 km par an ». [km, mois], null = Nissan ne donne pas de durée.
   « intensif » = conditions sévères : poussière, petits trajets, remorque, boue, eau… */
const SOURCE_NISSAN = 'nissan-1998';
const ENTRETIENS_NISSAN = [
  { nom: 'Vidange moteur', categorie: 'vidange', normal: [10000, 6], intensif: [5000, 3] },
  { nom: 'Filtre à huile', categorie: 'filtres', normal: [10000, 6], intensif: [5000, 3] },
  { nom: 'Filtre à air', categorie: 'filtres', normal: [40000, 24], intensif: [30000, 18] },
  { nom: 'Filtre à carburant', categorie: 'filtres', normal: [40000, 24], intensif: [20000, 12] },
  { nom: 'Courroie de distribution', categorie: 'distribution', normal: [80000, null], note: 'Courroies d’arbre à cames et de pompe à injection. Nissan ne fixe pas de durée.' },
  { nom: 'Jeu aux soupapes', categorie: 'moteur', normal: [20000, 12], note: 'Réglage.' },
  { nom: 'Courroies d’accessoires', categorie: 'moteur', normal: [10000, 6], note: 'Contrôle, remplacement si besoin.' },
  { nom: 'Liquide de refroidissement', categorie: 'refroidissement', normal: [60000, 36], note: 'Le tout premier remplacement était prévu à 80 000 km ou 48 mois.' },
  { nom: 'Liquide de frein', categorie: 'freinage', normal: [40000, 24], intensif: [20000, 12] },
  { nom: 'Contrôle des freins', categorie: 'freinage', normal: [20000, 12], intensif: [10000, 6] },
  { nom: 'Huile de boîte', categorie: 'boite', normal: [80000, null], note: 'Boîte manuelle. Nissan ne fixe pas de durée.' },
  { nom: 'Huile de boîte de transfert', categorie: 'transmission', normal: [60000, 36] },
  { nom: 'Huiles de ponts', categorie: 'ponts', normal: [60000, 36], intensif: [30000, 18], note: 'Nissan donne cet intervalle pour le pont autobloquant ou à blocage.' },
  { nom: 'Graissage des arbres de transmission', categorie: 'transmission', normal: [20000, 12], intensif: [10000, 6] },
  { nom: 'Graisse des roulements avant', categorie: 'suspension', normal: [40000, 24], note: 'Remplacement de la graisse.' },
  { nom: 'Contrôle des suspensions', categorie: 'suspension', normal: [20000, 12], intensif: [10000, 6], note: 'Direction, essieux, suspension et échappement.' },
  { nom: 'Pneumatiques', categorie: 'pneumatiques', normal: [20000, 12], note: 'Géométrie, permutation et équilibrage si besoin.' }
];

const VEHICULE_DEFAUT = {
  cle: 'vehicule', marque: 'Nissan', modele: 'Patrol Y61', annee: '1998',
  motorisation: '2.8 TD RD28', carburant: 'Diesel', immatriculation: '', vin: '', infos: '',
  photoId: null, majLe: 0
};

const nomCategorie = id => (CATEGORIES.find(c => c.id === id) || { nom: 'Autre' }).nom;
const nomTypeDoc = id => (TYPES_DOC.find(t => t.id === id) || { nom: 'Document' }).nom;

/* ---------- Outils ---------- */
const nouvelId = () => (self.crypto && crypto.randomUUID) ? crypto.randomUUID()
  : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
const arrondi = n => Math.round((n + Number.EPSILON) * 100) / 100;
const deux = n => String(n).padStart(2, '0');
const isoDate = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const aujourdhui = () => isoDate(new Date());
const versDate = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
const joursEntre = (a, b) => Math.round((versDate(b) - versDate(a)) / 86400000);
const milliers = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const fmtKm = n => n == null ? 'Non renseigné' : (n < 0 ? '-' : '') + milliers(Math.abs(Math.round(n))) + '\u00a0km';
const fmtEuro = n => {
  const v = arrondi(n || 0), a = Math.abs(v).toFixed(2).split('.');
  return (v < 0 ? '-' : '') + milliers(a[0]) + ',' + a[1] + '\u00a0€';
};
const fmtDate = s => { if (!s) return 'Non renseignée'; const [a, m, j] = s.split('-'); return `${j}/${m}/${a}`; };
const fmtNombre = n => n == null ? '' : String(n).replace('.', ',');
const fmtTaille = o => o >= 1073741824 ? fmtNombre((o / 1073741824).toFixed(1)) + '\u00a0Go' : o > 1048576 ? fmtNombre((o / 1048576).toFixed(1)) + '\u00a0Mo' : Math.max(1, Math.round(o / 1024)) + '\u00a0Ko';
const sansAccent = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* Lit « 1 234,56 » ou « 1234.56 ». Renvoie null si vide, NaN si illisible. */
function lireNombre(txt) {
  const t = String(txt == null ? '' : txt).replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  if (t === '') return null;
  return /^-?\d*\.?\d+$|^-?\d+\.$/.test(t) ? Number(t) : NaN;
}
function lireKm(txt) {
  const t = String(txt == null ? '' : txt).replace(/[\s\u00a0\u202f.]|km/gi, '');
  if (t === '') return null;
  return /^\d{1,7}$/.test(t) ? Number(t) : NaN;
}
function ajouterMois(iso, n) {
  const d = versDate(iso), jour = d.getDate();
  const cible = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const dernier = new Date(cible.getFullYear(), cible.getMonth() + 1, 0).getDate();
  cible.setDate(Math.min(jour, dernier));
  return isoDate(cible);
}

/* ---------- Calculs métier ---------- */
const totalPiece = p => arrondi((p.quantite == null ? 1 : p.quantite) * (p.prix || 0));

function couts(i) {
  const pieces = arrondi((i.pieces || []).reduce((s, p) => s + totalPiece(p), 0));
  const mainOeuvre = arrondi(i.mainOeuvre || 0);
  const calcule = arrondi(pieces + mainOeuvre);
  const total = i.totalManuel != null ? arrondi(i.totalManuel) : calcule;
  return { pieces, mainOeuvre, total, autre: arrondi(total - calcule) };
}

/* Tous les points kilométriques connus, du plus ancien au plus récent. */
function pointsKm(etat, sauf) {
  return [...etat.km.map(r => ({ id: r.id, date: r.date, km: r.km, source: 'releve' })),
    ...etat.interventions.map(i => ({ id: i.id, date: i.date, km: i.km, source: 'intervention' })),
    ...etat.pleins.map(p => ({ id: p.id, date: p.date, km: p.km, source: 'plein' }))]
    .filter(p => p.id !== sauf && p.km != null)
    .sort((a, b) => a.date.localeCompare(b.date) || a.km - b.km);
}
function kmActuel(etat) { const p = pointsKm(etat); return p.length ? p[p.length - 1].km : null; }

/* Signale un kilométrage qui contredit l'historique. */
function incoherenceKm(etat, date, km, sauf) {
  for (const p of pointsKm(etat, sauf)) {
    if (p.date < date && p.km > km) return `Le ${fmtDate(p.date)}, le compteur affichait déjà ${fmtKm(p.km)}.`;
    if (p.date > date && p.km < km) return `Plus tard, le ${fmtDate(p.date)}, le compteur n’affichait que ${fmtKm(p.km)}.`;
  }
  return null;
}

/* Calcule l'échéance et l'état d'un entretien.
   La dernière réalisation vient des interventions liées : modifier ou supprimer
   une intervention recalcule donc automatiquement l'échéance. */
function analyserEntretien(e, etat) {
  const liees = etat.interventions.filter(i => (i.entretienIds || []).includes(e.id));
  const maxi = l => l.length ? l.reduce((a, b) => a > b ? a : b) : null;
  const dernierKm = maxi([...liees.map(i => i.km), e.dernierKm].filter(x => x != null));
  const derniereDate = maxi([...liees.map(i => i.date), e.derniereDate].filter(Boolean));
  let echeanceKm = null, echeanceDate = null;
  if (e.mode === 'unique') { echeanceKm = e.echeanceKm; echeanceDate = e.echeanceDate; }
  else {
    if (e.tousLesKm && dernierKm != null) echeanceKm = dernierKm + e.tousLesKm;
    if (e.tousLesMois && derniereDate) echeanceDate = ajouterMois(derniereDate, e.tousLesMois);
  }
  const actuel = kmActuel(etat);
  const kmRestant = echeanceKm != null && actuel != null ? echeanceKm - actuel : null;
  const joursRestants = echeanceDate ? joursEntre(aujourdhui(), echeanceDate) : null;
  const alerteKm = e.alerteKm == null ? 1000 : e.alerteKm, alerteJours = e.alerteJours == null ? 30 : e.alerteJours;
  let statut;
  if (e.mode === 'unique' && liees.length) statut = 'fait';
  else if (kmRestant == null && joursRestants == null) statut = 'inconnu';
  else if ((kmRestant != null && kmRestant < 0) || (joursRestants != null && joursRestants < 0)) statut = 'retard';
  else if ((kmRestant != null && kmRestant <= alerteKm) || (joursRestants != null && joursRestants <= alerteJours)) statut = 'bientot';
  else statut = 'ok';
  /* Sert uniquement au tri : 40 km sont comptés comme un jour. */
  const urgence = Math.min(kmRestant == null ? Infinity : kmRestant / 40, joursRestants == null ? Infinity : joursRestants);
  return { e, dernierKm, derniereDate, echeanceKm, echeanceDate, kmRestant, joursRestants, statut, urgence };
}
const RANG = { retard: 0, bientot: 1, ok: 2, inconnu: 3, fait: 4 };
function analyserTout(etat) {
  return etat.entretiens.map(e => analyserEntretien(e, etat))
    .sort((a, b) => RANG[a.statut] - RANG[b.statut] || (a.urgence === b.urgence ? 0 : a.urgence - b.urgence) || a.e.nom.localeCompare(b.e.nom));
}

function bilanDepenses(etat) {
  const b = { total: 0, pieces: 0, mainOeuvre: 0, autre: 0, entretien: 0, reparation: 0, annees: {}, categories: {} };
  for (const i of etat.interventions) {
    const c = couts(i), an = i.date.slice(0, 4);
    b.total += c.total; b.pieces += c.pieces; b.mainOeuvre += c.mainOeuvre; b.autre += c.autre;
    b[i.nature === 'entretien' ? 'entretien' : 'reparation'] += c.total;
    b.annees[an] = (b.annees[an] || 0) + c.total;
    b.categories[i.categorie] = (b.categories[i.categorie] || 0) + c.total;
  }
  for (const k of ['total', 'pieces', 'mainOeuvre', 'autre', 'entretien', 'reparation']) b[k] = arrondi(b[k]);
  return b;
}
const triRecent = l => [...l].sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km || (b.creeLe || 0) - (a.creeLe || 0));

/* ---------- Base de données ---------- */
const BASE = 'carnet-patrol';
const TABLES = ['km', 'interventions', 'entretiens', 'docs', 'pleins'];   // enregistrements
const ETAT = { vehicule: { ...VEHICULE_DEFAUT }, sauvegarde: {}, km: [], interventions: [], entretiens: [], docs: [], pleins: [], supprimes: [] };

const BD = {
  db: null,
  ouvrir() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open(BASE, 2);
      r.onupgradeneeded = () => {
        const db = r.result;
        /* On ajoute seulement ce qui manque : les données existantes ne sont jamais touchées. */
        const creer = (n, cle) => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: cle }); };
        creer('kv', 'cle');
        for (const t of TABLES) creer(t, 'id');
        creer('fichiers', 'id');    // contenu binaire
        creer('supprimes', 'id');   // trace des suppressions (pour la fusion)
      };
      r.onsuccess = () => {
        BD.db = r.result;
        BD.db.onversionchange = () => BD.db.close();
        BD.db.onclose = () => { BD.db = null; };
        ok();
      };
      r.onerror = () => ko(r.error);
      r.onblocked = () => ko(new Error('Le carnet est ouvert ailleurs. Ferme les autres onglets.'));
    });
  },
  /* Écriture tout-ou-rien : la promesse n'aboutit que lorsque tout est écrit sur le disque. */
  async ecrire(tables, action) {
    if (!BD.db) await BD.ouvrir();
    return new Promise((ok, ko) => {
      let tx;
      try { tx = BD.db.transaction(tables, 'readwrite', { durability: 'strict' }); } catch (e) { return ko(e); }
      tx.oncomplete = () => ok();
      tx.onerror = () => ko(tx.error);
      tx.onabort = () => ko(tx.error || new Error('Écriture annulée'));
      try { action(n => tx.objectStore(n)); } catch (e) { tx.abort(); ko(e); }
    });
  },
  async lire(table, fn) {
    if (!BD.db) await BD.ouvrir();
    return new Promise((ok, ko) => {
      const r = fn(BD.db.transaction(table).objectStore(table));
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
  },
  tout: t => BD.lire(t, s => s.getAll()),
  async charger() {
    for (const t of [...TABLES, 'supprimes']) ETAT[t] = await BD.tout(t);
    ETAT.vehicule = { ...VEHICULE_DEFAUT, ...(await BD.lire('kv', s => s.get('vehicule')) || {}) };
    ETAT.sauvegarde = await BD.lire('kv', s => s.get('sauvegarde')) || { cle: 'sauvegarde', le: null, modifs: 0 };
  },
  async blob(docId) {
    const f = await BD.lire('fichiers', s => s.get(docId));
    return f ? new Blob([f.octets], { type: f.type }) : null;
  },
  /* Modifie des enregistrements et garde l'écran à jour.
     changements = { mettre: {table:[...]}, enlever: {table:[ids]}, fichiers: [{id,octets,type}], vehicule } */
  async appliquer({ mettre = {}, enlever = {}, fichiers = [], vehicule = null }) {
    const maintenant = Date.now();
    const sauvegarde = { ...ETAT.sauvegarde, cle: 'sauvegarde', modifs: (ETAT.sauvegarde.modifs || 0) + 1 };
    await BD.ecrire([...TABLES, 'fichiers', 'supprimes', 'kv'], s => {
      for (const f of fichiers) s('fichiers').put(f);
      for (const t in mettre) for (const x of mettre[t]) {
        x.majLe = maintenant; if (!x.creeLe) x.creeLe = maintenant;
        s(t).put(x); s('supprimes').delete(x.id);
      }
      for (const t in enlever) for (const id of enlever[t]) {
        s(t).delete(id); if (t === 'docs') s('fichiers').delete(id);
        s('supprimes').put({ id, table: t, le: maintenant });
      }
      if (vehicule) { vehicule.majLe = maintenant; s('kv').put(vehicule); }
      s('kv').put(sauvegarde);
    });
    await BD.charger();
    BD.prevenir();
    if (BD.apres) BD.apres();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  },
  async noterSauvegarde() {
    const s = { cle: 'sauvegarde', le: Date.now(), modifs: 0 };
    await BD.ecrire(['kv'], t => t('kv').put(s));
    ETAT.sauvegarde = s;
  },
  canal: 'BroadcastChannel' in self ? new BroadcastChannel('carnet-patrol') : null,
  prevenir() { if (BD.canal) BD.canal.postMessage('maj'); }
};
