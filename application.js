/* ============================================================
   application.js : navigation, formulaires et actions
   ============================================================ */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const contenu = $('#contenu'), fenetre = $('#fenetre');
let clicLien = false;
let F = null;               // formulaire d'intervention en cours
let pdfOuvert = null, urlsOuvertes = [], occupe = false, dernierHash = null;
const defilement = {};
const CLE_BROUILLON = 'carnet-patrol-brouillon';

/* ---------- Messages et fenêtres ---------- */
function message(txt, action, duree = 5000) {
  document.querySelectorAll('.message:not(:has(button))').forEach(x => x.remove());
  const m = document.createElement('div'); m.className = 'message'; m.textContent = txt;
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.nom; b.onclick = () => { m.remove(); action.faire(); }; m.append(b); }
  (fenetre.open ? fenetre : $('#messages')).append(m); setTimeout(() => m.remove(), action ? 10000 : duree);
}
function expliquer(e) {
  console.error(e);
  if (e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''))) return 'Cet appareil n’a plus assez de place. Rien n’a été modifié. Libère de l’espace puis recommence.';
  return (e && e.message && !/^(Failed|undefined|null|Cannot)/.test(e.message)) ? e.message : 'L’opération a échoué. Tes données n’ont pas été modifiées.';
}
function ouvrirFenetre(html) { fenetre.innerHTML = html; if (!fenetre.open) fenetre.showModal(); return fenetre; }
const fermerFenetre = () => { if (fenetre.open) fenetre.close(); };
function demander(titre, texte, choix) {
  return new Promise(ok => {
    ouvrirFenetre(`<h2>${esc(titre)}</h2>${texte ? `<p>${texte}</p>` : ''}<div class="pile">${choix.map((c, n) => `<button type="button" class="btn ${c.cls || ''}" data-n="${n}">${esc(c.nom)}</button>`).join('')}<button type="button" class="btn discret" data-n="-1">Annuler</button></div>`);
    let r = null;
    fenetre.querySelectorAll('button').forEach(b => b.onclick = () => { r = +b.dataset.n < 0 ? null : choix[b.dataset.n].valeur; fenetre.close(); });
    /* L'événement « close » d'une fenêtre précédente peut arriver en retard : on l'ignore tant que celle-ci est ouverte. */
    const fini = () => { if (fenetre.open) return; fenetre.removeEventListener('close', fini); ok(r); };
    fenetre.addEventListener('close', fini);
  });
}
const confirmer = (t, x, nom, cls = 'danger') => demander(t, x, [{ nom, valeur: true, cls }]);
async function patienter(texte, travail) {
  ouvrirFenetre(`<p class="attente" role="status">${esc(texte)}</p>`);
  const bloquer = e => e.preventDefault(); fenetre.addEventListener('cancel', bloquer);
  try { return await travail((n, t) => { const p = $('.attente', fenetre); if (p && t) p.textContent = `${texte} ${n} / ${t}`; }); }
  finally { fenetre.removeEventListener('cancel', bloquer); fermerFenetre(); await new Promise(r => setTimeout(r)); }
}

/* ---------- Fichiers : partager, télécharger, imprimer ---------- */
function telecharger(blob, nom) {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000);
}
const versFichier = (blob, nom) => new File([blob], nom, { type: blob.type });
const peutPartager = f => { try { return !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { return false; } };
async function partager(blob, nom) {
  const f = versFichier(blob, nom);
  if (!peutPartager(f)) { telecharger(blob, nom); message('Cet appareil ne propose pas le partage direct : le fichier a été téléchargé.'); return true; }
  try { await navigator.share({ files: [f] }); return true; }
  catch (e) { if (e.name === 'AbortError') return false; telecharger(blob, nom); return true; }
}
async function lancerImpression(blob) {
  try { await patienter('Préparation de l’impression…', () => imprimerPret(blob)); window.print(); } catch (e) { message(expliquer(e)); }
}
/* Fenêtre proposée une fois un fichier créé. */
function proposerFichier({ titre, texte, blob, nom, imprimable, extra, fait }) {
  const direct = peutPartager(versFichier(blob, nom));
  ouvrirFenetre(`<h2>${esc(titre)}</h2><p>${esc(texte || '')}</p><p class="note">${esc(nom)}, ${fmtTaille(blob.size)}</p><div class="pile">
    ${direct ? `<button type="button" class="btn principal" data-f="partager">${icone('partage')}${surIOS ? 'Partager ou enregistrer dans Fichiers' : 'Partager'}</button>` : ''}
    <button type="button" class="btn ${direct ? '' : 'principal'}" data-f="telecharger">${icone('sauvegardes')}Télécharger</button>
    ${imprimable ? `<button type="button" class="btn" data-f="imprimer">${icone('imprimer')}Imprimer</button>` : ''}
    ${extra ? `<button type="button" class="btn" data-f="extra">${icone('documents')}${esc(extra.nom)}</button>` : ''}
    <button type="button" class="btn discret" data-f="fermer">Fermer</button></div>`);
  fenetre.querySelectorAll('button').forEach(b => b.onclick = async () => {
    const f = b.dataset.f;
    if (f === 'fermer') return fermerFenetre();
    if (f === 'partager') { if (await partager(blob, nom) && fait) await fait(); }
    if (f === 'telecharger') { telecharger(blob, nom); if (fait) await fait(); }
    if (f === 'imprimer') { fermerFenetre(); await lancerImpression(blob); }
    if (f === 'extra') { b.disabled = true; try { await extra.faire(); b.innerHTML = icone('ok') + 'Conservé dans les documents'; } catch (e) { b.disabled = false; $('.note', fenetre).textContent = expliquer(e); } }
  });
}

/* ---------- Navigation ---------- */
const routeActuelle = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
const aller = h => { if (location.hash === h) rendre(); else { clicLien = true; location.hash = h; } };
function rendre(garder = false) {
  const r = routeActuelle();
  if (pdfOuvert) { pdfOuvert.fermer(); pdfOuvert = null; }
  urlsOuvertes.forEach(u => URL.revokeObjectURL(u)); urlsOuvertes = [];
  let html;
  switch (r[0]) {
    case undefined: html = ecranAccueil(); break;
    case 'historique': html = ecranHistorique(); break;
    case 'entretiens': html = ecranEntretiens(); break;
    case 'entretien': html = ecranFormEntretien(r[1]); break;
    case 'gasoil': ordrePlein = ['prixLitre', 'total', 'litres']; html = r[1] ? ecranFormPlein(r[1]) : ecranGasoil(); break;
    case 'documents': html = ecranDocuments(); break;
    case 'document': html = ecranDocument(r[1]); break;
    case 'depenses': html = ecranDepenses(); break;
    case 'vehicule': html = ecranVehicule(); break;
    case 'sauvegardes': html = ecranSauvegardes(); break;
    case 'aide': html = ecranAide(); break;
    case 'plus': html = ecranPlus(); break;
    case 'intervention':
      if (r[1] === 'nouvelle') { preparerFormulaire(null, r[2]); html = ecranFormulaire(F); }
      else if (r[2] === 'modifier' && ETAT.interventions.some(i => i.id === r[1])) { preparerFormulaire(r[1]); html = ecranFormulaire(F); }
      else html = ecranIntervention(r[1]);
      break;
    default: html = entete('Page introuvable') + vide('Cette page n’existe pas.', lienBtn('#/', 'Retour à l’accueil'));
  }
  const y = scrollY;
  $('#menu').innerHTML = ecranMenu(r); contenu.innerHTML = html;
  contenu.dataset.ecran = r[0] || 'accueil';
  const t = $('h1', contenu); document.title = (r[0] && t ? t.textContent + ' | ' : '') + 'Carnet Patrol';
  if (garder) scrollTo(0, y);
  if ($('#form-intervention')) majTotaux();
  apresAffichage();
}
async function apresAffichage() {
  const mois = $('.mois'); if (mois) mois.scrollLeft = mois.scrollWidth;   // le mois en cours est visible
  for (const img of contenu.querySelectorAll('img[data-photo]')) {
    const b = await BD.blob(img.dataset.photo).catch(() => null);
    if (b && img.isConnected) { const u = URL.createObjectURL(b); urlsOuvertes.push(u); img.src = u; }
  }
  const vis = $('#visionneuse');
  if (vis) {
    const d = ETAT.docs.find(x => x.id === vis.dataset.doc);
    try {
      const b = await BD.blob(d.id);
      if (!b) throw new Error('Le contenu de ce document est absent de cet appareil.');
      if (!vis.isConnected) return;
      if (d.type === 'application/pdf') { const p = await afficherPdf(b, vis); if (vis.isConnected) pdfOuvert = p; else p.fermer(); }
      else if (/^image\//.test(d.type) && d.vignette) { const u = URL.createObjectURL(b); urlsOuvertes.push(u); vis.innerHTML = `<img class="photo-plein" src="${u}" alt="${esc(d.nom)}">`; }
      else vis.innerHTML = '<p class="note">Ce type de fichier ne s’affiche pas ici. Télécharge-le ou partage-le pour l’ouvrir avec une autre application.</p>';
    } catch (e) { if (vis.isConnected) vis.innerHTML = `<p class="note">${esc(e.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe. Télécharge-le pour l’ouvrir.' : e.name === 'InvalidPDFException' ? 'Ce PDF est abîmé et ne peut pas s’afficher.' : expliquer(e))}</p>`; }
  }
  const st = $('#stockage');
  if (st) {
    const n = navigator.storage, e = n && n.estimate ? await n.estimate().catch(() => null) : null, p = n && n.persisted ? await n.persisted().catch(() => false) : false;
    st.textContent = `Pièces jointes : ${fmtTaille(ETAT.docs.reduce((s, d) => s + (d.taille || 0), 0))}. ` + (e && e.quota ? `Place disponible pour le carnet : environ ${fmtTaille(e.quota - e.usage)}. ` : '') + (p ? 'Stockage protégé : l’appareil ne l’effacera pas pour gagner de la place.' : 'Le stockage n’est pas encore marqué comme protégé par le navigateur : installe l’application et fais des sauvegardes.');
  }
}
addEventListener('hashchange', () => {
  if (dernierHash != null) defilement[dernierHash] = scrollY;
  dernierHash = location.hash; fermerFenetre(); rendre(); scrollTo(0, retourArriere ? defilement[location.hash] || 0 : 0); retourArriere = false;
  contenu.focus({ preventScroll: true });
});
let retourArriere = false;
addEventListener('popstate', () => { retourArriere = !clicLien; clicLien = false; });

/* ---------- Formulaire d'intervention ---------- */
function champsVierges(entretienId) {
  const e = ETAT.entretiens.find(x => x.id === entretienId), cat = e ? e.categorie : 'vidange', km = kmActuel(ETAT);
  return { date: aujourdhui(), km: km == null ? '' : String(km), categorie: cat, nature: e ? 'entretien' : CATEGORIES.find(c => c.id === cat).nature, titre: e ? e.nom : '', description: '', garage: '', mainOeuvre: '', totalManuel: '', commentaires: '', pieces: [], entretienIds: e ? [e.id] : [] };
}
function champsDepuis(i) {
  return { date: i.date, km: String(i.km), categorie: i.categorie, nature: i.nature, titre: i.titre, description: i.description || '', garage: i.garage || '', mainOeuvre: fmtNombre(i.mainOeuvre), totalManuel: fmtNombre(i.totalManuel), commentaires: i.commentaires || '', entretienIds: [...(i.entretienIds || [])],
    pieces: (i.pieces || []).map(p => ({ ...p, quantite: fmtNombre(p.quantite), prix: fmtNombre(p.prix) })) };
}
function preparerFormulaire(id, entretienId) {
  const cle = id || 'nouvelle' + (entretienId ? '/' + entretienId : '');
  if (F && F.cle === cle) return;     // on revient sur une saisie en cours
  const i = id && ETAT.interventions.find(x => x.id === id);
  F = { cle, id, majLe: i ? i.majLe : 0, champs: i ? champsDepuis(i) : champsVierges(entretienId), nouveaux: [], retires: [], recupere: false, touche: false, idNouveau: nouvelId() };
  try {
    const b = JSON.parse(localStorage.getItem(CLE_BROUILLON) || 'null');
    if (b && b.cle === cle && b.majLe === F.majLe && b.champs && Array.isArray(b.champs.pieces)) { F.champs = { ...F.champs, ...b.champs }; F.recupere = F.touche = true; }
  } catch (e) { /* brouillon illisible : ignoré */ }
}
function garderBrouillon() { F.touche = true; try { localStorage.setItem(CLE_BROUILLON, JSON.stringify({ cle: F.cle, majLe: F.majLe, champs: F.champs })); } catch (e) { /* facultatif */ } }
function oublierBrouillon() { F = null; try { localStorage.removeItem(CLE_BROUILLON); } catch (e) { /* facultatif */ } }

function majTotaux() {
  const f = F.champs, v = t => { const n = lireNombre(t); return n == null || isNaN(n) ? null : n; };
  const pieces = f.pieces.map(p => ({ quantite: v(p.quantite), prix: v(p.prix) }));
  pieces.forEach((p, n) => { const el = $(`[data-total-piece="${n}"]`); if (el) el.textContent = fmtEuro(totalPiece(p)); });
  $('#total-form').textContent = fmtEuro(couts({ pieces, mainOeuvre: v(f.mainOeuvre), totalManuel: v(f.totalManuel) }).total);
}
function signaler(form, nom, txt) {
  $('#erreur-form', form).textContent = txt;
  const el = typeof nom === 'string' ? form.elements[nom] : nom;
  if (el && el.focus) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
  return false;
}
async function enregistrerIntervention(form) {
  const f = F.champs; form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid')); $('#erreur-form').textContent = '';
  if (!/^\d{4}-\d\d-\d\d$/.test(f.date)) return signaler(form, 'date', 'Indique la date de l’intervention.');
  if (f.date > aujourdhui()) return signaler(form, 'date', 'La date est dans le futur. Pour un travail à venir, crée plutôt un entretien à prévoir.');
  const km = lireKm(f.km);
  if (km == null || isNaN(km)) return signaler(form, 'km', 'Indique le kilométrage en chiffres, par exemple 185000.');
  const pieces = [];
  for (const [n, p] of f.pieces.entries()) {
    if (![p.nom, p.marque, p.reference, p.prix].some(x => String(x || '').trim())) continue;
    const q = lireNombre(p.quantite), prix = lireNombre(p.prix), ch = k => form.querySelector(`[data-piece="${n}"][data-k="${k}"]`);
    if (!String(p.nom || '').trim()) return signaler(form, ch('nom'), `Donne un nom à la pièce ${n + 1}.`);
    if (q != null && !(q > 0)) return signaler(form, ch('quantite'), `La quantité de la pièce ${n + 1} n’est pas valide.`);
    if (prix != null && !(prix >= 0)) return signaler(form, ch('prix'), `Le prix de la pièce ${n + 1} n’est pas valide.`);
    pieces.push({ nom: p.nom.trim(), marque: (p.marque || '').trim(), reference: (p.reference || '').trim(), quantite: q == null ? 1 : q, unite: p.unite || '', prix });
  }
  const mo = lireNombre(f.mainOeuvre), tot = lireNombre(f.totalManuel);
  if (mo != null && !(mo >= 0)) return signaler(form, 'mainOeuvre', 'Le coût de la main-d’œuvre n’est pas valide.');
  if (tot != null && !(tot >= 0)) return signaler(form, 'totalManuel', 'Le total de la facture n’est pas valide.');
  const souci = incoherenceKm(ETAT, f.date, km, F.id);
  if (souci && !await confirmer('Vérifie le kilométrage', `${esc(souci)} Tu as saisi ${fmtKm(km)} au ${fmtDate(f.date)}.`, 'Enregistrer quand même', '')) return;
  const ancien = F.id && ETAT.interventions.find(x => x.id === F.id), id = F.id || F.idNouveau;
  const i = { ...(ancien || {}), id, date: f.date, km, categorie: f.categorie, nature: f.nature, titre: f.titre.trim() || nomCategorie(f.categorie), description: f.description.trim(), garage: f.garage.trim(), mainOeuvre: mo, totalManuel: tot, commentaires: f.commentaires.trim(), pieces, entretienIds: f.entretienIds };
  await BD.appliquer({ mettre: { interventions: [i], docs: F.nouveaux.map(x => ({ ...x.doc, interventionId: id })) }, enlever: { docs: F.retires }, fichiers: F.nouveaux.map(x => ({ id: x.doc.id, octets: x.octets, type: x.doc.type })) });
  oublierBrouillon(); message('Intervention enregistrée.');
  clicLien = true; location.replace('#/intervention/' + id);
}

/* ---------- Autres formulaires ---------- */
async function enregistrerEntretien(form) {
  const d = new FormData(form), t = k => String(d.get(k) || '').trim(), id = form.dataset.id, ancien = ETAT.entretiens.find(x => x.id === id);
  $('#erreur-form').textContent = '';
  if (!t('nom')) return signaler(form, 'nom', 'Donne un nom à cet entretien.');
  const e = { ...(ancien || { id: nouvelId() }), nom: t('nom'), categorie: t('categorie'), mode: t('mode'), confirme: d.has('confirme'), notes: t('notes'), derniereDate: t('derniereDate') || null, echeanceDate: t('echeanceDate') || null };
  for (const k of ['tousLesKm', 'tousLesMois', 'dernierKm', 'echeanceKm', 'alerteKm', 'alerteJours']) {
    e[k] = lireKm(t(k)); if (Number.isNaN(e[k])) return signaler(form, k, 'Saisis un nombre entier.');
  }
  if (ancien && (ancien.tousLesKm !== e.tousLesKm || ancien.tousLesMois !== e.tousLesMois)) e.source = null;
  if (e.mode === 'unique' ? e.echeanceKm == null && !e.echeanceDate : !e.tousLesKm && !e.tousLesMois) return signaler(form, e.mode === 'unique' ? 'echeanceKm' : 'tousLesKm', 'Indique au moins un kilométrage ou une durée.');
  if (e.tousLesMois > 600) return signaler(form, 'tousLesMois', 'Cette durée est trop longue.');
  if (e.derniereDate && e.derniereDate > aujourdhui()) return signaler(form, 'derniereDate', 'La dernière réalisation est dans le futur.');
  await BD.appliquer({ mettre: { entretiens: [e] } }); message('Entretien enregistré.'); aller('#/entretiens');
}
async function enregistrerVehicule(form) {
  const v = { ...ETAT.vehicule }; for (const [k, x] of new FormData(form)) v[k] = x.trim();
  await BD.appliquer({ vehicule: v }); rendre(true); message('Fiche enregistrée.');
}
function fenetreKm() {
  const km = kmActuel(ETAT);
  ouvrirFenetre(`<h2>Kilométrage</h2><form id="form-km" novalidate>${champ('km', 'Kilométrage au compteur', '', `inputmode="numeric" placeholder="${km == null ? '185000' : km}"`, km == null ? '' : `Dernier relevé : ${fmtKm(km)}`)}${champ('date', 'Date du relevé', aujourdhui(), `type="date" max="${aujourdhui()}"`)}<p class="erreur" id="erreur-form" role="alert"></p><div class="pile"><button class="btn principal" type="submit">Enregistrer</button><button type="button" class="btn discret" data-action="fermer">Annuler</button></div></form>`);
}
async function enregistrerKm(form) {
  const km = lireKm(form.km.value), date = form.date.value, avant = kmActuel(ETAT);
  if (km == null || isNaN(km)) return signaler(form, 'km', 'Indique le kilométrage en chiffres, par exemple 185000.');
  if (!date || date > aujourdhui()) return signaler(form, 'date', 'Choisis une date qui n’est pas dans le futur.');
  fermerFenetre();
  const souci = incoherenceKm(ETAT, date, km);
  if (souci && !await confirmer('Vérifie le kilométrage', `${esc(souci)} Tu as saisi ${fmtKm(km)}.`, 'Enregistrer quand même', '')) return;
  await BD.appliquer({ mettre: { km: [{ id: nouvelId(), date, km }] } });
  rendre(true); message('Kilométrage enregistré.');
  const c = $('.compteur', contenu);
  if (c) { c.outerHTML = compteur(kmActuel(ETAT), avant || 0); requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.tambour > span').forEach(s => { s.style.transform = `translateY(-${s.dataset.vers}0%)`; }))); }
}
/* Applique les intervalles du manuel Nissan : ajoute les entretiens absents, corrige les autres après accord. */
const suiviNomme = nom => ETAT.entretiens.find(e => e.mode !== 'unique' && sansAccent(e.nom) === sansAccent(nom));
const fmtIntervalle = (km, mois) => [km && fmtKm(km), mois && mois + '\u00a0mois'].filter(Boolean).join(' ou ');
function fenetreExemples() {
  ouvrirFenetre(`<h2>Valeurs Nissan</h2><p class="note">Manuel d’atelier Patrol Y61 de 1998, pour moins de 30 000 km par an.</p><form id="form-exemples">
    <fieldset class="champ choix"><legend>Mon utilisation</legend><label><input type="radio" name="usage" value="normal" checked><span>Normale</span></label><label><input type="radio" name="usage" value="intensif"><span>Intensive</span></label></fieldset>
    <p class="note">Intensive : poussière, boue, eau, remorque ou petits trajets répétés.</p>
    <div class="coches">${ENTRETIENS_NISSAN.map((x, n) => { const e = suiviNomme(x.nom), i = x.intensif || x.normal; return `<label><input type="checkbox" name="ex" value="${n}" checked><span>${x.nom}<small class="v-normal">${fmtIntervalle(...x.normal)}</small><small class="v-intensif">${fmtIntervalle(...i)}</small>${e ? `<small>Remplace ton réglage : ${fmtIntervalle(e.tousLesKm, e.tousLesMois)}</small>` : ''}${x.note ? `<small>${x.note}</small>` : ''}</span></label>`; }).join('')}</div>
    <div class="pile collante"><button class="btn principal" type="submit">Appliquer la sélection</button><button type="button" class="btn discret" data-action="fermer">Annuler</button></div></form>`);
}
function fenetreClasser(d) {
  ouvrirFenetre(`<h2>Classement du document</h2><form id="form-classer" data-id="${esc(d.id)}">${champ('nom', 'Nom', d.nom)}<label class="champ">Type<select name="genre">${TYPES_DOC.map(t => `<option value="${t.id}"${t.id === d.genre ? ' selected' : ''}>${t.nom}</option>`).join('')}</select></label><label class="champ">Intervention<select name="interventionId"><option value="">Aucune (document général)</option>${triRecent(ETAT.interventions).map(i => `<option value="${esc(i.id)}"${i.id === d.interventionId ? ' selected' : ''}>${fmtDate(i.date)} ${esc(i.titre)}</option>`).join('')}</select></label><div class="pile"><button class="btn principal" type="submit">Enregistrer</button><button type="button" class="btn discret" data-action="fermer">Annuler</button></div></form>`);
}

/* ---------- Suppressions (toujours confirmées, avec retour en arrière) ---------- */
async function supprimer(changement, retour, txt, vers) {
  await BD.appliquer({ enlever: changement });
  if (vers) aller(vers); else rendre(true);
  message(txt, { nom: 'Rétablir', faire: () => executer(async () => { await BD.appliquer(retour); rendre(true); message('Rétabli.'); }) });
}
const contenus = async docs => (await Promise.all(docs.map(d => BD.lire('fichiers', s => s.get(d.id))))).filter(Boolean);

/* ---------- Actions des boutons ---------- */
const ACTIONS = {
  contenu: () => contenu.focus(),
  fermer: fermerFenetre, km: fenetreKm, exemples: fenetreExemples,
  installer: async () => { const p = window.invitationInstallation; if (p) { window.invitationInstallation = null; await p.prompt(); rendre(true); } },
  'effacer-filtres': () => { Object.assign(FILTRES, { q: '', annee: '', categorie: '', piece: '', kmMin: '', kmMax: '' }); rendre(); },
  'filtre-doc': b => { filtreDoc = b.dataset.id; rendre(true); },
  'ajouter-piece': b => {
    const m = { huile: { nom: 'Huile moteur', unite: 'L' }, filtre: { nom: 'Filtre à huile' } }[b.dataset.modele] || {};
    F.champs.pieces.push({ nom: '', marque: '', reference: '', quantite: b.dataset.modele === 'huile' ? '' : '1', unite: '', prix: '', ...m });
    $('#bloc-pieces').innerHTML = blocPieces(F.champs); majTotaux(); garderBrouillon();
    const n = F.champs.pieces.length - 1; $(`[data-piece="${n}"][data-k="${m.nom ? 'marque' : 'nom'}"]`).focus();
  },
  'retirer-piece': b => { F.champs.pieces.splice(+b.dataset.n, 1); $('#bloc-pieces').innerHTML = blocPieces(F.champs); majTotaux(); garderBrouillon(); },
  'retirer-fichier': b => { const n = F.nouveaux.findIndex(x => x.doc.id === b.dataset.id); if (n >= 0) F.nouveaux.splice(n, 1); else F.retires.push(b.dataset.id); F.touche = true; $('#bloc-fichiers').innerHTML = blocFichiers(F); },
  repartir: async () => { if (await confirmer('Repartir de zéro ?', 'La saisie récupérée sera effacée.', 'Effacer la saisie')) { oublierBrouillon(); rendre(); } },
  'annuler-form': async () => { if (F.touche && !await confirmer('Abandonner la saisie ?', 'Ce que tu as saisi ne sera pas enregistré.', 'Abandonner')) return; const id = F.id; oublierBrouillon(); aller(id ? '#/intervention/' + id : '#/'); },
  'supprimer-intervention': async b => {
    const i = ETAT.interventions.find(x => x.id === b.dataset.id), docs = ETAT.docs.filter(d => d.interventionId === i.id);
    if (!await confirmer('Supprimer cette intervention ?', `« ${esc(i.titre)} » du ${fmtDate(i.date)}${docs.length ? ` et ${docs.length > 1 ? `ses ${docs.length} pièces jointes seront supprimées` : 'sa pièce jointe seront supprimées'}` : ' sera supprimée'}.`, 'Supprimer')) return;
    const fichiers = await contenus(docs);
    await supprimer({ interventions: [i.id], docs: docs.map(d => d.id) }, { mettre: { interventions: [i], docs }, fichiers }, 'Intervention supprimée.', '#/historique');
  },
  'supprimer-entretien': async b => { const e = ETAT.entretiens.find(x => x.id === b.dataset.id); if (await confirmer('Supprimer ce suivi ?', `« ${esc(e.nom)} » ne sera plus suivi. Les interventions déjà faites restent dans l’historique.`, 'Supprimer')) await supprimer({ entretiens: [e.id] }, { mettre: { entretiens: [e] } }, 'Entretien supprimé.', '#/entretiens'); },
  'supprimer-plein': async b => { const p = ETAT.pleins.find(x => x.id === b.dataset.id); if (await confirmer('Supprimer ce plein ?', `${fmtEuro(p.total)} le ${fmtDate(p.date)}.`, 'Supprimer')) await supprimer({ pleins: [p.id] }, { mettre: { pleins: [p] } }, 'Plein supprimé.', '#/gasoil'); },
  'activer-notifs': async () => { const p = await Notification.requestPermission(); rendre(true); if (p === 'granted') { await notifier('Notifications activées', 'Tu seras prévenu ici quand un entretien approche.'); setTimeout(() => verifierAlertes().catch(console.warn), 4000); } },
  'tester-notif': () => notifier('Essai du Carnet Patrol', 'Les notifications fonctionnent sur cet appareil.'),
  'calendrier-tout': () => proposerCalendrier(analyserTout(ETAT).filter(a => a.statut !== 'fait'), 'rappels-patrol.ics'),
  'supprimer-km': async b => { const r = ETAT.km.find(x => x.id === b.dataset.id); if (await confirmer('Supprimer ce relevé ?', `${fmtKm(r.km)} le ${fmtDate(r.date)}.`, 'Supprimer')) await supprimer({ km: [r.id] }, { mettre: { km: [r] } }, 'Relevé supprimé.'); },
  'supprimer-doc': async b => { const d = ETAT.docs.find(x => x.id === b.dataset.id); if (!await confirmer('Supprimer ce document ?', esc(d.nom), 'Supprimer')) return; const fichiers = await contenus([d]); await supprimer({ docs: [d.id] }, { mettre: { docs: [d] }, fichiers }, 'Document supprimé.', ETAT.interventions.some(i => i.id === d.interventionId) ? '#/intervention/' + d.interventionId : '#/documents'); },
  'classer-doc': b => fenetreClasser(ETAT.docs.find(x => x.id === b.dataset.id)),
  'partager-doc': async b => { const d = ETAT.docs.find(x => x.id === b.dataset.id); await partager(await BD.blob(d.id), d.nom); },
  'telecharger-doc': async b => { const d = ETAT.docs.find(x => x.id === b.dataset.id); telecharger(await BD.blob(d.id), d.nom); },
  'imprimer-doc': async b => lancerImpression(await BD.blob(b.dataset.id)),
  calendrier: b => { const a = analyserEntretien(ETAT.entretiens.find(x => x.id === b.dataset.id), ETAT); proposerCalendrier([a], nomSur(a.e.nom) + '.ics'); },
  'pdf-intervention': async b => {
    const i = ETAT.interventions.find(x => x.id === b.dataset.id), r = await patienter('Création du compte rendu…', () => pdfIntervention(i));
    proposerFichier({ titre: 'Compte rendu prêt', blob: r.blob, nom: r.nom, imprimable: true, extra: { nom: 'Conserver dans les documents', faire: async () => {
      const anciens = ETAT.docs.filter(d => d.interventionId === i.id && d.genre === 'compte-rendu' && d.nom === r.nom).map(d => d.id), octets = await r.blob.arrayBuffer(), id = nouvelId();
      await BD.appliquer({ enlever: { docs: anciens }, mettre: { docs: [{ id, interventionId: i.id, type: 'application/pdf', genre: 'compte-rendu', nom: r.nom, taille: octets.byteLength, vignette: null, date: aujourdhui() }] }, fichiers: [{ id, octets, type: 'application/pdf' }] });
      rendre(true);
    } } });
  },
  'pdf-global': async () => { const r = await patienter('Création du rapport…', () => pdfGlobal()); proposerFichier({ titre: 'Rapport complet prêt', blob: r.blob, nom: r.nom, imprimable: true }); },
  csv: () => proposerFichier({ titre: 'Tableau prêt', blob: new Blob([csvHistorique(ETAT)], { type: 'text/csv' }), nom: `historique-patrol-${aujourdhui()}.csv` }),
  sauvegarder: async () => {
    const r = await patienter('Création de la sauvegarde…', p => creerSauvegarde(p));
    proposerFichier({ titre: 'Sauvegarde prête', texte: (r.manquants.length ? `Attention, contenu introuvable pour : ${r.manquants.join(', ')}. ` : '') + 'Range-la ailleurs que sur cet appareil : iCloud Drive, ordinateur ou clé USB.', blob: r.blob, nom: r.nom, fait: async () => { await BD.noterSauvegarde(); rendre(true); } });
  }
};

/* ---------- Fichiers choisis ---------- */
async function recevoirFichiers(input) {
  const files = [...input.files], cible = input.dataset.fichier, genre = input.dataset.genre; input.value = '';
  if (!files.length) return;
  if (cible === 'sauvegarde') return importer(files[0]);
  const prets = await patienter(files.length > 1 ? 'Ajout des fichiers…' : 'Ajout du fichier…', async p => { const l = []; for (const f of files) { l.push(await preparerFichier(f, genre)); p(l.length, files.length); } return l; });
  if (cible === 'formulaire') { F.nouveaux.push(...prets); garderBrouillon(); $('#bloc-fichiers').innerHTML = blocFichiers(F); return; }
  const fichiers = prets.map(x => ({ id: x.doc.id, octets: x.octets, type: x.doc.type }));
  if (cible === 'vehicule') {
    if (!prets[0].doc.vignette) throw new Error('Cette image ne peut pas s’afficher. Choisis une photo JPEG ou PNG.');
    const anciens = ETAT.docs.filter(d => d.genre === 'vehicule').map(d => d.id);
    await BD.appliquer({ enlever: { docs: anciens }, mettre: { docs: [{ ...prets[0].doc, genre: 'vehicule', interventionId: null }] }, fichiers, vehicule: { ...ETAT.vehicule, photoId: prets[0].doc.id } });
  } else await BD.appliquer({ mettre: { docs: prets.map(x => ({ ...x.doc, interventionId: cible === 'general' ? null : cible.slice('intervention:'.length) })) }, fichiers });
  rendre(true); message(prets.length > 1 ? 'Fichiers ajoutés.' : cible === 'vehicule' ? 'Photo enregistrée.' : 'Fichier ajouté.');
}
async function importer(fichier) {
  const s = await patienter('Lecture de la sauvegarde…', () => lireSauvegarde(fichier)), d = s.data;
  const res = `Sauvegarde du ${new Date(d.creeLe).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} : ${pluriel(d.interventions.length, 'intervention', 'interventions')}, ${pluriel(d.entretiens.length, 'entretien suivi', 'entretiens suivis')}, ${pluriel(d.pleins.length, 'plein', 'pleins')}, ${pluriel(d.docs.length, 'pièce jointe', 'pièces jointes')}.`;
  const rempli = TABLES.some(t => ETAT[t].length);
  const mode = await demander('Importer cette sauvegarde ?', res + (rempli ? '<br><br><b>Fusionner</b> garde tes données actuelles et ajoute ce qui est nouveau ou plus récent. <b>Tout remplacer</b> efface le contenu de cet appareil.' : ''),
    rempli ? [{ nom: 'Fusionner', valeur: 'fusionner', cls: 'principal' }, { nom: 'Tout remplacer', valeur: 'remplacer', cls: 'danger' }] : [{ nom: 'Restaurer', valeur: 'remplacer', cls: 'principal' }]);
  if (!mode) return;
  if (mode === 'remplacer' && rempli && !await confirmer('Remplacer toutes les données ?', `Cet appareil contient ${pluriel(ETAT.interventions.length, 'intervention', 'interventions')} et ${pluriel(ETAT.docs.length, 'pièce jointe', 'pièces jointes')}. Ce contenu sera effacé et tu ne pourras pas revenir en arrière sans sauvegarde.`, 'Tout remplacer')) return;
  await patienter('Restauration…', p => restaurer(s, mode, p));
  oublierBrouillon(); aller('#/'); message('Sauvegarde importée.');
}

/* ---------- Écouteurs ---------- */
async function executer(f) {
  if (occupe) return; occupe = true;
  try { await f(); } catch (e) { fermerFenetre(); message(expliquer(e), null, 9000); } finally { occupe = false; }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]');
  if (b) { if (b.tagName === 'A') e.preventDefault(); executer(() => ACTIONS[b.dataset.action](b)); return; }
  if (e.target.closest('a[href^="#"]')) { clicLien = true; setTimeout(() => { clicLien = false; }, 500); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  executer(async () => {
    if (f.id === 'form-intervention') await enregistrerIntervention(f);
    else if (f.id === 'form-entretien') await enregistrerEntretien(f);
    else if (f.id === 'form-vehicule') await enregistrerVehicule(f);
    else if (f.id === 'form-km') await enregistrerKm(f);
    else if (f.id === 'form-plein') await enregistrerPlein(f);
    else if (f.id === 'form-exemples') {
      const d = new FormData(f), usage = d.get('usage'), l = d.getAll('ex').map(n => {
        const x = ENTRETIENS_NISSAN[n], [km, mois] = x[usage] || x.normal;
        return { ...(suiviNomme(x.nom) || { id: nouvelId(), nom: x.nom, categorie: x.categorie, mode: 'intervalle', notes: x.note || '', dernierKm: null, derniereDate: null, echeanceKm: null, echeanceDate: null, alerteKm: 1000, alerteJours: 30 }), tousLesKm: km, tousLesMois: mois, confirme: true, source: SOURCE_NISSAN };
      });
      fermerFenetre(); if (l.length) { await BD.appliquer({ mettre: { entretiens: l } }); rendre(); message('Valeurs Nissan appliquées. Indique la dernière réalisation des entretiens « à compléter ».'); }
    } else if (f.id === 'form-classer') {
      const d = ETAT.docs.find(x => x.id === f.dataset.id); fermerFenetre();
      await BD.appliquer({ mettre: { docs: [{ ...d, nom: f.nom.value.trim() || d.nom, genre: f.genre.value, interventionId: f.interventionId.value || null }] } }); rendre(); message('Classement enregistré.');
    }
  });
});
function saisie(e) {
  const t = e.target;
  if (t.type === 'file') { if (e.type === 'change') executer(() => recevoirFichiers(t)); return; }
  if (t.dataset.filtre) { FILTRES[t.dataset.filtre] = t.value; $('#resultats').innerHTML = resultatsHistorique(); $('#nb-filtres').textContent = nbFiltres() ? ` (${nbFiltres()})` : ''; return; }
  if (t.closest('#form-plein')) { if (e.type === 'input') calculerPlein(t.form, t.name); return; }
  if (F && t.closest('#form-intervention')) {
    const f = F.champs;
    if (t.dataset.piece) f.pieces[t.dataset.piece][t.dataset.k] = t.value;
    else if (t.name === 'entretienIds') f.entretienIds = [...document.querySelectorAll('[name=entretienIds]:checked')].map(x => x.value);
    else if (t.name) f[t.name] = t.value;
    if (t.name === 'categorie' && e.type === 'change') {
      const n = CATEGORIES.find(c => c.id === t.value).nature; f.nature = n; $(`[name=nature][value=${n}]`).checked = true; $('[name=titre]').placeholder = nomCategorie(t.value);
    }
    majTotaux(); garderBrouillon();
  }
}
document.addEventListener('input', saisie); document.addEventListener('change', saisie);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.invitationInstallation = e; if (!routeActuelle().length) rendre(true); });
addEventListener('appinstalled', () => { window.invitationInstallation = null; if (!routeActuelle().length) rendre(true); });
/* Autre onglet ouvert : on relit les données, sans interrompre une saisie. */
if (BD.canal) BD.canal.onmessage = async () => { await BD.charger(); if (!contenu.querySelector('form') && !fenetre.open) rendre(true); };
/* Rouverte le lendemain : les échéances sont recalculées. */
let jourAffiche = aujourdhui();
document.addEventListener('visibilitychange', () => { if (!document.hidden && jourAffiche !== aujourdhui()) { jourAffiche = aujourdhui(); if (!contenu.querySelector('form')) rendre(true); } if (!document.hidden && BD.apres) BD.apres(); });

/* ---------- Démarrage ---------- */
(async () => {
  try { await BD.ouvrir(); await BD.charger(); }
  catch (e) { console.error(e); contenu.innerHTML = '<div class="vide"><h1>Le carnet ne peut pas s’ouvrir</h1><p>Le navigateur refuse l’accès au stockage. Quitte la navigation privée, ferme les autres onglets du carnet, puis recharge la page.</p></div>'; return; }
  dernierHash = location.hash; rendre();
  BD.apres = () => verifierAlertes().catch(console.warn);
  BD.apres();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      let recharge = false;
      const proposer = sw => message('Une nouvelle version est prête.', { nom: 'Mettre à jour', faire: () => { recharge = true; sw.postMessage('activer'); } });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (recharge) location.reload(); });
      if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
      reg.addEventListener('updatefound', () => { const sw = reg.installing; sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) proposer(sw); }); });
    } catch (e) { console.warn('Mode hors ligne indisponible', e); }
  }
})();
