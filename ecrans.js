/* ============================================================
   ecrans.js : construction des écrans (HTML)
   ============================================================ */
'use strict';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escLignes = s => esc(s).replace(/\n/g, '<br>');
const pluriel = (n, un, plus) => `${milliers(n)}\u00a0${n > 1 ? plus : un}`;

const TRACES = {
  accueil: '<path d="M3 13a9 9 0 0 1 18 0v5H3z"/><path d="m12 14 4-4"/>',
  historique: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r=".8"/><circle cx="3.5" cy="12" r=".8"/><circle cx="3.5" cy="18" r=".8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  entretiens: '<path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3L16.700 8.300"/><path d="M14.700 6.300a5 5 0 0 1 5-3.300l-2.500 2.500 1.300 1.300L21 4.300a5 5 0 0 1-1.300 7"/>',
  gasoil: '<path d="M4 21V4h10v17M2.500 21h13M7 8h4M14 12h2.500v5a2 2 0 0 0 4 0V9l-3.500-3.500"/>',
  cloche: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  documents: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  depenses: '<path d="M4 20h16M7 16v-5M12 16V5M17 16v-8"/>',
  vehicule: '<path d="M2 16v-5l3-1 2-5h9l3 5 3 1v5z"/><path d="M5 10h14"/><circle cx="7" cy="17" r="2.500"/><circle cx="17" cy="17" r="2.500"/>',
  sauvegardes: '<path d="M12 3v11M8 10l4 4 4-4M4 16v4h16v-4"/>',
  aide: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 17v.01"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', alerte: '<path d="M12 4 2.500 20h19zM12 10v4M12 17v.01"/>',
  retard: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.500v.01"/>', horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  retour: '<path d="m15 5-7 7 7 7"/>', droite: '<path d="m9 5 7 7-7 7"/>', corbeille: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  crayon: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', photo: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  recherche: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>', partage: '<path d="M12 15V3M8 7l4-4 4 4M5 12v9h14v-9"/>',
  imprimer: '<path d="M7 9V3h10v6M7 18H3V9h18v9h-4M7 14h10v7H7z"/>', calendrier: '<path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"/>'
};
const icone = n => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${TRACES[n] || ''}</svg>`;

const NOM_STATUT = { ok: 'À jour', bientot: 'Bientôt', retard: 'En retard', inconnu: 'À compléter', fait: 'Terminé' };
const ICONE_STATUT = { ok: 'ok', bientot: 'alerte', retard: 'retard', inconnu: 'horloge', fait: 'ok' };
const badge = s => `<span class="badge st-${s}">${icone(ICONE_STATUT[s])}${NOM_STATUT[s]}</span>`;

const MENU = [['', 'accueil', 'Accueil'], ['historique', 'historique', 'Historique'], ['intervention/nouvelle', 'plus', 'Ajouter'], ['gasoil', 'gasoil', 'Gasoil'], ['entretiens', 'entretiens', 'Entretiens'],
  ['documents', 'documents', 'Documents'], ['depenses', 'depenses', 'Dépenses'], ['vehicule', 'vehicule', 'Véhicule'], ['sauvegardes', 'sauvegardes', 'Sauvegardes'], ['aide', 'aide', 'Aide']];
const DANS_PLUS = ['documents', 'depenses', 'vehicule', 'sauvegardes', 'aide', 'plus', 'document'];

function ecranMenu(route) {
  const r0 = route[0] || '';
  const actif = c => c === 'intervention/nouvelle' ? r0 === 'intervention' && route[1] === 'nouvelle'
    : c === r0 || (c === 'historique' && r0 === 'intervention' && route[1] !== 'nouvelle') || (c === 'entretiens' && r0 === 'entretien') || (c === 'documents' && r0 === 'document');
  return `<div class="marque"><b>Carnet Patrol</b><span>${esc(ETAT.vehicule.motorisation)}</span></div>` +
    MENU.map(([c, i, n]) => `<a href="#/${c}" class="lien-menu${DANS_PLUS.includes(c) ? ' bureau' : ''}${i === 'plus' ? ' ajouter' : ''}"${actif(c) ? ' aria-current="page"' : ''}>${icone(i)}<span>${n}</span></a>`).join('') +
    `<a href="#/plus" class="lien-menu mobile"${DANS_PLUS.includes(r0) ? ' aria-current="page"' : ''}>${icone('menu')}<span>Plus</span></a>`;
}

const entete = (titre, actions = '', retour = '') => `<header class="entete">${retour ? `<a class="btn-icone" href="${retour}" aria-label="Retour">${icone('retour')}</a>` : ''}<h1>${titre}</h1>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`;
const vide = (texte, action = '') => `<div class="vide"><p>${texte}</p>${action}</div>`;
const lienBtn = (href, txt, cls = '', ic = '') => `<a class="btn ${cls}" href="${href}">${ic ? icone(ic) : ''}${txt}</a>`;
const btn = (action, txt, cls = '', ic = '', id = '') => `<button type="button" class="btn ${cls}" data-action="${action}"${id ? ` data-id="${esc(id)}"` : ''}>${ic ? icone(ic) : ''}${txt}</button>`;

/* ---------- Textes d'échéance ---------- */
function texteReste(a) {
  const t = [];
  if (a.kmRestant != null) t.push(a.kmRestant < 0 ? `${fmtKm(-a.kmRestant)} de retard` : a.kmRestant === 0 ? 'à faire maintenant' : `encore ${fmtKm(a.kmRestant)}`);
  if (a.joursRestants != null) {
    const j = Math.abs(a.joursRestants), d = j < 60 ? pluriel(j, 'jour', 'jours') : `${Math.round(j / 30.44)}\u00a0mois`;
    t.push(a.joursRestants < 0 ? `${d} de retard` : a.joursRestants === 0 ? 'échéance aujourd’hui' : (t.length ? 'ou ' : 'encore ') + d);
  }
  if (t.length === 2 && (a.kmRestant <= 0) !== (a.joursRestants <= 0)) t[1] = t[1].replace(/^ou /, 'encore ');
  return t.length ? t.join(t.length === 2 && t[1].startsWith('ou ') ? ' ' : ', ') : a.statut === 'fait' ? 'Réalisé' : (kmActuel(ETAT) == null && a.echeanceKm != null) ? 'Renseigne le kilométrage actuel' : 'Indique la dernière réalisation';
}
const texteEcheance = a => [a.echeanceKm != null && fmtKm(a.echeanceKm), a.echeanceDate && 'le ' + fmtDate(a.echeanceDate)].filter(Boolean).join(' ou ');

const prevision = a => { const p = a.statut === 'fait' || a.statut === 'retard' ? null : datePrevue(a); return p && p.estimee ? `<small>À ton rythme : vers ${versDate(p.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</small>` : ''; };
function ligneEntretien(a) {
  return `<a class="ligne ligne-entretien bord-${a.statut}" href="#/entretien/${esc(a.e.id)}"><div><strong>${esc(a.e.nom)}</strong><span class="reste">${texteReste(a)}</span>
    ${texteEcheance(a) && a.statut !== 'fait' ? `<small>Échéance : ${texteEcheance(a)}</small>` : ''}${prevision(a)}${a.e.mode === 'unique' ? '' : a.e.source === SOURCE_NISSAN ? '<small>Intervalle Nissan</small>' : !a.e.confirme ? '<small class="a-confirmer">Intervalle à confirmer</small>' : ''}</div>${badge(a.statut)}</a>`;
}
function ligneIntervention(i, details = false) {
  const nb = ETAT.docs.filter(d => d.interventionId === i.id).length, p = (i.pieces || []).map(x => x.nom).filter(Boolean);
  return `<a class="ligne" href="#/intervention/${esc(i.id)}"><div><strong>${esc(i.titre)}</strong><span>${fmtDate(i.date)}, ${fmtKm(i.km)}</span>
    <small>${esc(nomCategorie(i.categorie))}</small>${details && p.length ? `<small>Pièces : ${esc(p.join(', '))}</small>` : ''}${nb ? `<small>${pluriel(nb, 'document', 'documents')}</small>` : ''}</div><b class="montant">${fmtEuro(couts(i).total)}</b></a>`;
}

/* ---------- Compteur kilométrique ---------- */
function compteur(km, depuis) {
  const ch = v => String(Math.min(999999, v == null ? 0 : v)).padStart(6, '0').split('');
  const a = ch(km), b = ch(depuis == null ? km : depuis);
  return `<div class="compteur${km == null ? ' eteint' : ''}" role="img" aria-label="${km == null ? 'Kilométrage non renseigné' : fmtKm(km)}">${a.map((c, n) => `<span class="tambour"><span style="transform:translateY(-${b[n]}0%)" data-vers="${c}">${'0123456789'.split('').map(x => `<i>${x}</i>`).join('')}</span></span>`).join('')}<em>km</em></div>`;
}
const DESSIN = `<svg viewBox="0 0 400 190" role="img" aria-label="Silhouette de tout-terrain"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M30 128V88l96-9 38-41h176l16 44v46h-22"/><path d="M120 128h140M30 128h16"/><path d="M137 80h217M173 47h44v32h-70zM229 47h48v32h-48zM289 47h44l11 32h-55z"/><path d="M222 80v44M283 80v40M160 34h176M30 100h22M20 118h22v14H20zM352 118h20v12h-20z"/><path d="M362 74h14v42h-14z"/>
  <circle cx="83" cy="138" r="31"/><circle cx="83" cy="138" r="13"/><circle cx="297" cy="138" r="31"/><circle cx="297" cy="138" r="13"/><path d="M8 169h384"/></g></svg>`;

/* ---------- Accueil ---------- */
function ecranAccueil() {
  const v = ETAT.vehicule, km = kmActuel(ETAT), tout = analyserTout(ETAT), par = s => tout.filter(a => a.statut === s);
  const retard = par('retard'), bientot = par('bientot'), ok = par('ok'), recents = triRecent(ETAT.interventions), prochain = [...retard, ...bientot, ...ok][0];
  const global = retard.length ? 'retard' : bientot.length ? 'bientot' : ok.length ? 'ok' : 'inconnu';
  const phrase = { retard: pluriel(retard.length, 'entretien en retard', 'entretiens en retard'), bientot: pluriel(bientot.length, 'entretien bientôt nécessaire', 'entretiens bientôt nécessaires'), ok: 'Entretien à jour', inconnu: 'Aucune échéance suivie pour l’instant' }[global];
  const jSauv = ETAT.sauvegarde.le ? Math.floor((Date.now() - ETAT.sauvegarde.le) / 86400000) : null;
  const avecDonnees = ETAT.interventions.length || ETAT.pleins.length || ETAT.docs.length;
  const alerteSauv = avecDonnees && ETAT.sauvegarde.modifs > 0 && (jSauv == null || jSauv >= 30);
  return `${bandeauInstallation()}
  <section class="hero"><div class="hero-photo">${v.photoId ? `<img data-photo="${esc(v.photoId)}" alt="Photo de mon ${esc(nomVehicule(v))}">` : DESSIN}
    <label class="btn petit photo-btn">${icone('photo')}${v.photoId ? 'Changer la photo' : 'Ajouter ma photo'}<input type="file" accept="image/*" data-fichier="vehicule"></label></div>
    <div class="hero-infos"><h1>${esc(nomVehicule(v))}</h1><p>${esc([v.annee, v.motorisation].filter(Boolean).join(', '))}</p>${compteur(km)}${btn('km', km == null ? 'Saisir le kilométrage' : 'Mettre à jour le kilométrage', '', 'crayon')}</div></section>
  <a class="etat-global st-${global}" href="#/entretiens">${icone(ICONE_STATUT[global])}<span>${phrase}</span>${icone('droite')}</a>
  ${alerteSauv ? `<div class="alerte"><p><strong>${jSauv == null ? 'Tu n’as encore aucune sauvegarde.' : `Dernière sauvegarde il y a ${jSauv} jours.`}</strong> Tes données ne sont que sur cet appareil.</p>${lienBtn('#/sauvegardes', 'Sauvegarder', 'petit')}</div>` : ''}
  <dl class="chiffres quatre"><div><dt>Interventions</dt><dd>${milliers(recents.length)}</dd></div><div><dt>Entretien et réparations</dt><dd>${fmtEuro(bilanDepenses(ETAT).total)}</dd></div><div><dt>Gasoil</dt><dd>${fmtEuro(bilanCarburant(ETAT).total)}</dd></div><div><dt>Dernière intervention</dt><dd>${recents[0] ? fmtDate(recents[0].date) : 'Aucune'}</dd></div></dl>
  <div class="colonnes"><div>
    ${prochain ? `<section><h2>Prochain entretien</h2><div class="liste">${ligneEntretien(prochain)}</div></section>` : ''}
    ${retard.length > 1 ? `<section><h2>Aussi en retard</h2><div class="liste">${retard.slice(1).map(ligneEntretien).join('')}</div></section>` : ''}
    <section><h2>À venir</h2>${[...bientot, ...ok].some(a => a !== prochain) ? `<div class="liste">${[...bientot, ...ok].filter(a => a !== prochain).slice(0, 5).map(ligneEntretien).join('')}</div>` : vide(tout.length ? 'Aucun autre entretien à venir.' : 'Ajoute les entretiens à surveiller pour voir ici ce qui approche.', tout.length ? '' : lienBtn('#/entretiens', 'Choisir mes entretiens'))}
    ${par('inconnu').length ? `<p class="note"><a href="#/entretiens">${pluriel(par('inconnu').length, 'entretien à compléter', 'entretiens à compléter')}</a></p>` : ''}</section></div>
  <section><h2>Dernières interventions</h2>${recents.length ? `<div class="liste">${recents.slice(0, 4).map(i => ligneIntervention(i)).join('')}</div>` : vide('Enregistre ta première intervention : vidange, réparation, pièce changée…', lienBtn('#/intervention/nouvelle', 'Ajouter une intervention', 'principal', 'plus'))}</section></div>`;
}
const surIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const estInstallee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function bandeauInstallation() {
  if (estInstallee()) return '';
  if (surIOS) return `<div class="alerte"><p><strong>Installe d’abord l’application.</strong> Touche Partager, puis « Sur l’écran d’accueil », et saisis tes données depuis l’icône : Safari et l’application installée ne partagent pas leurs données.</p>${lienBtn('#/aide', 'Voir le guide', 'petit')}</div>`;
  return window.invitationInstallation ? `<div class="alerte"><p>Installe le carnet sur cet appareil pour l’ouvrir comme une application.</p>${btn('installer', 'Installer', 'petit')}</div>` : '';
}

/* ---------- Historique ---------- */
const FILTRES = { q: '', annee: '', categorie: '', piece: '', kmMin: '', kmMax: '', ordre: 'recent' };
function interventionsFiltrees() {
  const f = FILTRES, q = sansAccent(f.q).split(/\s+/).filter(Boolean), pc = sansAccent(f.piece), a = lireKm(f.kmMin), b = lireKm(f.kmMax);
  const l = triRecent(ETAT.interventions).filter(i => {
    if (f.annee && !i.date.startsWith(f.annee)) return false;
    if (f.categorie && i.categorie !== f.categorie) return false;
    if (a != null && !isNaN(a) && i.km < a) return false;
    if (b != null && !isNaN(b) && i.km > b) return false;
    const pieces = (i.pieces || []).map(p => [p.nom, p.marque, p.reference].join(' ')).join(' ');
    if (pc && !sansAccent(pieces).includes(pc)) return false;
    if (!q.length) return true;
    const tout = sansAccent([i.titre, i.description, i.garage, i.commentaires, nomCategorie(i.categorie), pieces, i.km, fmtDate(i.date), ...ETAT.docs.filter(d => d.interventionId === i.id).map(d => d.nom)].join(' '));
    return q.every(m => tout.includes(m));
  });
  return f.ordre === 'ancien' ? l.reverse() : l;
}
const nbFiltres = () => ['annee', 'categorie', 'piece', 'kmMin', 'kmMax'].filter(k => FILTRES[k]).length;
function resultatsHistorique() {
  const l = interventionsFiltrees();
  if (!l.length) return vide(ETAT.interventions.length ? 'Aucune intervention ne correspond à ta recherche.' : 'L’historique est vide.', ETAT.interventions.length ? btn('effacer-filtres', 'Effacer les filtres') : lienBtn('#/intervention/nouvelle', 'Ajouter une intervention', 'principal', 'plus'));
  let h = `<p class="note">${pluriel(l.length, 'intervention', 'interventions')}, ${fmtEuro(l.reduce((s, i) => s + couts(i).total, 0))}</p>`, an = '';
  for (const i of l) {
    const a = i.date.slice(0, 4);
    if (a !== an) { h += `${an ? '</div>' : ''}<h2>${a}</h2><div class="liste">`; an = a; }
    h += ligneIntervention(i, true);
  }
  return h + '</div>';
}
function ecranHistorique() {
  const annees = [...new Set(ETAT.interventions.map(i => i.date.slice(0, 4)))].sort().reverse(), f = FILTRES;
  const pieces = [...new Set(ETAT.interventions.flatMap(i => (i.pieces || []).map(p => p.nom)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const opt = (v, n, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${esc(n)}</option>`;
  return entete('Historique', btn('pdf-global', 'Rapport PDF complet', '', 'documents')) +
    `<div class="recherche">${icone('recherche')}<input type="search" data-filtre="q" value="${esc(f.q)}" placeholder="Rechercher une réparation, une référence…" aria-label="Rechercher dans l’historique" autocomplete="off"></div>
    <details class="filtres"${nbFiltres() ? ' open' : ''}><summary>Filtres<span id="nb-filtres">${nbFiltres() ? ` (${nbFiltres()})` : ''}</span></summary><div class="grille">
      <label>Année<select data-filtre="annee">${opt('', 'Toutes', f.annee)}${annees.map(a => opt(a, a, f.annee)).join('')}</select></label>
      <label>Type d’intervention<select data-filtre="categorie">${opt('', 'Tous', f.categorie)}${CATEGORIES.map(c => opt(c.id, c.nom, f.categorie)).join('')}</select></label>
      <label>Pièce remplacée<input data-filtre="piece" value="${esc(f.piece)}" list="liste-pieces" autocomplete="off"><datalist id="liste-pieces">${pieces.map(p => opt(p, p)).join('')}</datalist></label>
      <label>Ordre<select data-filtre="ordre">${opt('recent', 'Du plus récent au plus ancien', f.ordre)}${opt('ancien', 'Du plus ancien au plus récent', f.ordre)}</select></label>
      <label>À partir de (km)<input data-filtre="kmMin" inputmode="numeric" value="${esc(f.kmMin)}"></label><label>Jusqu’à (km)<input data-filtre="kmMax" inputmode="numeric" value="${esc(f.kmMax)}"></label></div>
      ${btn('effacer-filtres', 'Effacer les filtres', 'petit')}</details><div id="resultats">${resultatsHistorique()}</div>`;
}

/* ---------- Fiche d'une intervention ---------- */
function carteDoc(d, avecLien = false) {
  const i = avecLien && ETAT.interventions.find(x => x.id === d.interventionId);
  return `<a class="doc" href="#/document/${esc(d.id)}">${/^data:image\/jpeg/.test(d.vignette || '') ? `<img src="${esc(d.vignette)}" alt="" loading="lazy">` : `<span class="doc-icone">${icone('documents')}<b>${d.type === 'application/pdf' ? 'PDF' : esc((d.nom.match(/\.(\w{1,5})$/) || ['', 'Fichier'])[1].toUpperCase())}</b></span>`}
    <span class="doc-txt"><strong>${esc(nomTypeDoc(d.genre))}</strong><small>${esc(d.nom)}</small>${avecLien ? `<small>${i ? esc(i.titre) + ', ' + fmtDate(i.date) : 'Document général du véhicule'}</small>` : ''}</span></a>`;
}
function ecranIntervention(id) {
  const i = ETAT.interventions.find(x => x.id === id);
  if (!i) return entete('Intervention introuvable', '', '#/historique') + vide('Cette intervention a été supprimée.', lienBtn('#/historique', 'Voir l’historique'));
  const c = couts(i), docs = ETAT.docs.filter(d => d.interventionId === id), photos = docs.filter(d => d.genre.startsWith('photo-')), autres = docs.filter(d => !photos.includes(d));
  const bloc = (t, x) => x ? `<section><h2>${t}</h2><p class="texte">${escLignes(x)}</p></section>` : '';
  const suivi = ETAT.entretiens.filter(e => (i.entretienIds || []).includes(e.id)).map(e => analyserEntretien(e, ETAT));
  return entete(esc(i.titre), '', '#/historique') + `<div class="barre">${btn('pdf-intervention', 'Compte rendu PDF', 'principal', 'documents', id)}${lienBtn(`#/intervention/${esc(id)}/modifier`, 'Modifier', '', 'crayon')}${btn('supprimer-intervention', 'Supprimer', 'danger', 'corbeille', id)}</div>
  <dl class="fiche"><div><dt>Date</dt><dd>${fmtDate(i.date)}</dd></div><div><dt>Kilométrage</dt><dd>${fmtKm(i.km)}</dd></div><div><dt>Type</dt><dd>${esc(nomCategorie(i.categorie))}</dd></div><div><dt>Nature</dt><dd>${i.nature === 'entretien' ? 'Entretien' : 'Réparation'}</dd></div>${i.garage ? `<div><dt>Réalisée par</dt><dd>${esc(i.garage)}</dd></div>` : ''}</dl>
  ${bloc('Travaux effectués', i.description)}
  ${(i.pieces || []).length ? `<section><h2>Pièces</h2><div class="liste">${i.pieces.map(p => `<div class="ligne"><div><strong>${esc(p.nom)}</strong><span>${esc([p.marque, p.reference && 'réf. ' + p.reference].filter(Boolean).join(', '))}</span><small>Quantité : ${fmtNombre(p.quantite == null ? 1 : p.quantite)} ${esc(p.unite)}${p.prix != null ? `, ${fmtEuro(p.prix)} l’unité` : ''}</small></div><b class="montant">${p.prix != null ? fmtEuro(totalPiece(p)) : ''}</b></div>`).join('')}</div></section>` : ''}
  <section><h2>Coûts</h2><dl class="fiche couts"><div><dt>Pièces</dt><dd>${fmtEuro(c.pieces)}</dd></div><div><dt>Main-d’œuvre</dt><dd>${fmtEuro(c.mainOeuvre)}</dd></div>${c.autre ? `<div><dt>${c.autre < 0 ? 'Remise' : 'Autres frais ou non détaillé'}</dt><dd>${fmtEuro(c.autre)}</dd></div>` : ''}<div class="total"><dt>Total</dt><dd>${fmtEuro(c.total)}</dd></div></dl></section>
  ${bloc('Commentaires', i.commentaires)}
  ${suivi.length ? `<section><h2>Entretiens mis à jour</h2><div class="liste">${suivi.map(ligneEntretien).join('')}</div></section>` : ''}
  <section><h2>Photos</h2>${photos.length ? `<div class="docs">${photos.map(d => carteDoc(d)).join('')}</div>` : '<p class="note">Aucune photo.</p>'}</section>
  <section><h2>Factures et documents</h2>${autres.length ? `<div class="docs">${autres.map(d => carteDoc(d)).join('')}</div>` : '<p class="note">Aucun document.</p>'}</section>
  <section><h2>Ajouter une pièce jointe</h2>${boutonsAjout('intervention:' + id)}</section>`;
}
function boutonsAjout(cible) {
  return `<div class="ajouts">${TYPES_DOC.filter(t => t.id !== 'compte-rendu').map(t => `<label class="btn petit">${icone(t.id.startsWith('photo') ? 'photo' : 'documents')}${t.nom}<input type="file" multiple ${t.id.startsWith('photo') ? 'accept="image/*"' : t.id === 'technique' ? '' : 'accept="application/pdf,image/*"'} data-fichier="${esc(cible)}" data-genre="${t.id}"></label>`).join('')}</div>`;
}

/* ---------- Formulaire d'intervention ---------- */
const champ = (nom, lib, val, attrs = '', aide = '') => `<label class="champ">${lib}<input name="${nom}" value="${esc(val)}" ${attrs}>${aide ? `<small>${aide}</small>` : ''}</label>`;
const zone = (nom, lib, val, attrs = '') => `<label class="champ large">${lib}<textarea name="${nom}" rows="4" ${attrs}>${esc(val)}</textarea></label>`;
function lignePiece(p, n) {
  const c = (k, l, a = '') => `<label class="champ">${l}<input data-piece="${n}" data-k="${k}" value="${esc(p[k])}" ${a}></label>`;
  return `<fieldset class="piece"><legend>Pièce ${n + 1}</legend>${c('nom', 'Désignation', 'autocomplete="off"')}${c('marque', 'Marque')}${c('reference', 'Référence', 'autocapitalize="characters" autocorrect="off" spellcheck="false"')}
    <div class="trio">${c('quantite', 'Quantité', 'inputmode="decimal"')}<label class="champ">Unité<select data-piece="${n}" data-k="unite">${['', 'L', 'kg', 'm'].map(u => `<option value="${u}"${u === (p.unite || '') ? ' selected' : ''}>${u || 'pièce'}</option>`).join('')}</select></label>${c('prix', 'Prix unitaire (€)', 'inputmode="decimal"')}</div>
    <div class="piece-pied"><span>Total : <b data-total-piece="${n}"></b></span><button type="button" class="btn petit" data-action="retirer-piece" data-n="${n}">${icone('corbeille')}Retirer</button></div></fieldset>`;
}
const blocPieces = f => f.pieces.map(lignePiece).join('') + `<div class="ajouts"><button type="button" class="btn petit" data-action="ajouter-piece">${icone('plus')}Ajouter une pièce</button><button type="button" class="btn petit" data-action="ajouter-piece" data-modele="huile">${icone('plus')}Huile</button><button type="button" class="btn petit" data-action="ajouter-piece" data-modele="filtre">${icone('plus')}Filtre</button></div>`;
function blocFichiers(F) {
  const existants = F.id ? ETAT.docs.filter(d => d.interventionId === F.id && !F.retires.includes(d.id)) : [], tous = [...existants, ...F.nouveaux.map(x => x.doc)];
  return `${tous.length ? `<div class="docs">${tous.map(d => `<div class="doc">${d.vignette ? `<img src="${esc(d.vignette)}" alt="">` : `<span class="doc-icone">${icone('documents')}</span>`}<span class="doc-txt"><strong>${esc(nomTypeDoc(d.genre))}</strong><small>${esc(d.nom)}</small></span><button type="button" class="btn petit" data-action="retirer-fichier" data-id="${esc(d.id)}">${icone('corbeille')}Retirer</button></div>`).join('')}</div>` : ''}${boutonsAjout('formulaire')}`;
}
function ecranFormulaire(F) {
  const f = F.champs, ent = analyserTout(ETAT).filter(a => a.statut !== 'fait' || (f.entretienIds || []).includes(a.e.id)).map(a => a.e);
  ent.sort((a, b) => (b.categorie === f.categorie) - (a.categorie === f.categorie));
  return entete(F.id ? 'Modifier l’intervention' : 'Nouvelle intervention', '', F.id ? `#/intervention/${esc(F.id)}` : '#/') +
  `${F.recupere ? `<div class="alerte"><p>Ta saisie non enregistrée a été récupérée. Vérifie les photos et documents avant d’enregistrer.</p>${btn('repartir', 'Repartir de zéro', 'petit')}</div>` : ''}
  <form id="form-intervention" novalidate autocomplete="off"><div class="grille">
    ${champ('date', 'Date', f.date, `type="date" max="${aujourdhui()}" required`)}${champ('km', 'Kilométrage', f.km, 'inputmode="numeric" required', kmActuel(ETAT) != null ? `Dernier relevé : ${fmtKm(kmActuel(ETAT))}` : '')}
    <label class="champ">Type d’intervention<select name="categorie">${CATEGORIES.map(c => `<option value="${c.id}"${c.id === f.categorie ? ' selected' : ''}>${c.nom}</option>`).join('')}</select></label>
    <fieldset class="champ choix"><legend>Compter dans</legend>${[['entretien', 'Entretiens'], ['reparation', 'Réparations']].map(([v, n]) => `<label><input type="radio" name="nature" value="${v}"${f.nature === v ? ' checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
    ${champ('titre', 'Nom de la réparation ou de l’entretien', f.titre, `placeholder="${esc(nomCategorie(f.categorie))}"`)}${champ('garage', 'Garage ou personne', f.garage, 'list="liste-garages"')}<datalist id="liste-garages">${[...new Set(ETAT.interventions.map(i => i.garage).filter(Boolean))].map(g => `<option value="${esc(g)}">`).join('')}</datalist>
    ${zone('description', 'Travaux effectués', f.description)}</div>
    <section><h2>Pièces et fournitures</h2><div id="bloc-pieces">${blocPieces(f)}</div></section>
    <section><h2>Coûts</h2><div class="grille">${champ('mainOeuvre', 'Main-d’œuvre (€)', f.mainOeuvre, 'inputmode="decimal"')}${champ('totalManuel', 'Total de la facture (€), si différent', f.totalManuel, 'inputmode="decimal"', 'Laisse vide pour utiliser le calcul automatique.')}</div><p class="total-form">Coût total <b id="total-form"></b></p></section>
    <section><h2>Observations</h2>${zone('commentaires', 'Commentaires personnels', f.commentaires)}</section>
    <section><h2>Photos et documents</h2><div id="bloc-fichiers">${blocFichiers(F)}</div></section>
    ${ent.length ? `<section><h2>Entretiens réalisés</h2><p class="note">Coche ceux que cette intervention a couverts : leur prochaine échéance sera recalculée.</p><div class="coches">${ent.map(e => `<label><input type="checkbox" name="entretienIds" value="${esc(e.id)}"${(f.entretienIds || []).includes(e.id) ? ' checked' : ''}><span>${esc(e.nom)}</span></label>`).join('')}</div></section>` : ''}
    <p class="erreur" id="erreur-form" role="alert"></p><div class="barre collante"><button class="btn principal" type="submit">${icone('ok')}Enregistrer</button>${btn('annuler-form', 'Annuler')}</div></form>`;
}

/* ---------- Entretiens ---------- */
function ecranEntretiens() {
  const t = analyserTout(ETAT);
  const groupe = (s, n) => { const l = t.filter(a => a.statut === s); return l.length ? `<section><h2>${n}</h2><div class="liste">${l.map(ligneEntretien).join('')}</div></section>` : ''; };
  return entete('Entretiens à prévoir') + `<div class="barre">${lienBtn('#/entretien/nouveau', 'Créer un entretien', 'principal', 'plus')}${btn('exemples', 'Appliquer les valeurs Nissan')}</div>
  ${t.some(a => !a.e.confirme && a.e.mode !== 'unique') ? '<div class="alerte"><p>Les intervalles marqués « à confirmer » ne viennent pas de Nissan. Touche « Appliquer les valeurs Nissan » pour les remplacer.</p></div>' : ''}
  ${rappelsEnHaut() ? blocRappels() : ''}${t.length ? groupe('retard', 'En retard') + groupe('bientot', 'Bientôt nécessaires') + groupe('ok', 'À jour') + groupe('inconnu', 'À compléter') + groupe('fait', 'Terminés') : vide('Aucun entretien suivi. Pars des valeurs Nissan (vidange, filtres, courroie…) ou crée le tien.')}${rappelsEnHaut() ? '' : blocRappels()}`;
}
function ecranFormEntretien(id) {
  const neuf = id === 'nouveau', e = neuf ? { mode: 'intervalle', categorie: 'vidange' } : ETAT.entretiens.find(x => x.id === id);
  if (!e) return entete('Entretien introuvable', '', '#/entretiens');
  const a = neuf ? null : analyserEntretien(e, ETAT), n = v => v == null ? '' : v;
  const liees = neuf ? [] : triRecent(ETAT.interventions.filter(i => (i.entretienIds || []).includes(id)));
  return entete(neuf ? 'Nouvel entretien' : esc(e.nom), '', '#/entretiens') +
  (a ? `<div class="resume bord-${a.statut}">${badge(a.statut)}<p class="reste">${texteReste(a)}</p>${texteEcheance(a) && a.statut !== 'fait' ? `<p>Prochaine échéance : ${texteEcheance(a)}</p>` : ''}${a.dernierKm != null || a.derniereDate ? `<p>Dernière fois : ${[a.dernierKm != null && fmtKm(a.dernierKm), a.derniereDate && 'le ' + fmtDate(a.derniereDate)].filter(Boolean).join(', ')}</p>` : ''}
    ${prevision(a)}${e.source === SOURCE_NISSAN ? '<p>Intervalle du manuel d’atelier Nissan 1998, moins de 30 000 km par an.</p>' : ''}${a.statut !== 'fait' ? `<div class="barre">${lienBtn(`#/intervention/nouvelle/${esc(id)}`, 'Enregistrer la réalisation', 'principal', 'ok')}${datePrevue(a) ? btn('calendrier', 'Mettre au calendrier', '', 'calendrier', id) : ''}</div>` : ''}</div>` : '') +
  `<form id="form-entretien" data-id="${neuf ? '' : esc(id)}" novalidate autocomplete="off"><div class="grille">${champ('nom', 'Nom', e.nom, 'required')}<label class="champ">Catégorie<select name="categorie">${CATEGORIES.map(c => `<option value="${c.id}"${c.id === e.categorie ? ' selected' : ''}>${c.nom}</option>`).join('')}</select></label>
    <fieldset class="champ choix large"><legend>Échéance</legend><label><input type="radio" name="mode" value="intervalle"${e.mode !== 'unique' ? ' checked' : ''}><span>Se répète</span></label><label><input type="radio" name="mode" value="unique"${e.mode === 'unique' ? ' checked' : ''}><span>Une seule fois</span></label></fieldset></div>
    <div class="si-intervalle grille">${champ('tousLesKm', 'Tous les (km)', n(e.tousLesKm), 'inputmode="numeric"')}${champ('tousLesMois', 'Tous les (mois)', n(e.tousLesMois), 'inputmode="numeric"', 'Remplis les km, les mois ou les deux : la première limite atteinte compte.')}
      ${champ('dernierKm', 'Fait la dernière fois à (km)', n(e.dernierKm), 'inputmode="numeric"')}${champ('derniereDate', 'Fait la dernière fois le', n(e.derniereDate), `type="date" max="${aujourdhui()}"`)}
      <div class="coches large"><label><input type="checkbox" name="confirme"${e.confirme ? ' checked' : ''}><span>J’ai vérifié cet intervalle dans la documentation de mon véhicule</span></label></div></div>
    <div class="si-unique grille">${champ('echeanceKm', 'À faire à (km)', n(e.echeanceKm), 'inputmode="numeric"')}${champ('echeanceDate', 'À faire avant le', n(e.echeanceDate), 'type="date"')}</div>
    <div class="grille">${champ('alerteKm', 'Prévenir quand il reste (km)', e.alerteKm == null ? 1000 : e.alerteKm, 'inputmode="numeric"')}${champ('alerteJours', 'Prévenir quand il reste (jours)', e.alerteJours == null ? 30 : e.alerteJours, 'inputmode="numeric"')}${zone('notes', 'Notes', e.notes)}</div>
    <p class="erreur" id="erreur-form" role="alert"></p><div class="barre"><button class="btn principal" type="submit">${icone('ok')}Enregistrer</button>${neuf ? '' : btn('supprimer-entretien', 'Supprimer', 'danger', 'corbeille', id)}</div></form>
  ${liees.length ? `<section><h2>Déjà réalisé</h2><div class="liste">${liees.map(i => ligneIntervention(i)).join('')}</div></section>` : ''}`;
}

/* ---------- Documents ---------- */
let filtreDoc = '';
function ecranDocuments() {
  const l = ETAT.docs.filter(d => !filtreDoc || d.genre === filtreDoc).filter(d => d.genre !== 'vehicule').sort((a, b) => (b.creeLe || 0) - (a.creeLe || 0));
  const presents = TYPES_DOC.filter(t => ETAT.docs.some(d => d.genre === t.id));
  return entete('Documents') + (presents.length ? `<div class="puces" role="group" aria-label="Filtrer par type">${[{ id: '', nom: 'Tous' }, ...presents].map(t => `<button type="button" data-action="filtre-doc" data-id="${t.id}" aria-pressed="${filtreDoc === t.id}">${t.nom}</button>`).join('')}</div>` : '') +
  (l.length ? `<div class="docs">${l.map(d => carteDoc(d, true)).join('')}</div>` : vide('Les factures, devis et photos ajoutés à tes interventions apparaissent ici.')) +
  `<section><h2>Ajouter un document général</h2><p class="note">Pour ce qui ne concerne pas une intervention précise : carte grise, revue technique, notice… Pour une facture, ouvre plutôt l’intervention concernée.</p><div class="ajouts"><label class="btn">${icone('documents')}Choisir un fichier<input type="file" multiple data-fichier="general" data-genre="technique"></label></div></section>`;
}
function ecranDocument(id) {
  const d = ETAT.docs.find(x => x.id === id);
  if (!d) return entete('Document introuvable', '', '#/documents') + vide('Ce document a été supprimé.');
  const i = ETAT.interventions.find(x => x.id === d.interventionId);
  return entete(esc(nomTypeDoc(d.genre)), '', i ? `#/intervention/${esc(i.id)}` : '#/documents') + `<p class="note">${esc(d.nom)}, ${fmtTaille(d.taille)}${i ? `. Lié à <a href="#/intervention/${esc(i.id)}">${esc(i.titre)} du ${fmtDate(i.date)}</a>` : '. Document général du véhicule'}</p>
  <div class="barre">${btn('partager-doc', 'Partager', '', 'partage', id)}${btn('telecharger-doc', 'Télécharger', '', 'sauvegardes', id)}${/^image\/|pdf$/.test(d.type) ? btn('imprimer-doc', 'Imprimer', '', 'imprimer', id) : ''}${btn('classer-doc', 'Modifier le classement', '', 'crayon', id)}${btn('supprimer-doc', 'Supprimer', 'danger', 'corbeille', id)}</div><div id="visionneuse" data-doc="${esc(id)}"><p class="note">Ouverture…</p></div>`;
}

/* ---------- Dépenses ---------- */
function ecranDepenses() {
  const b = bilanDepenses(ETAT);
  if (!ETAT.interventions.length) return entete('Dépenses') + vide('Les dépenses se calculent à partir de tes interventions.', lienBtn('#/intervention/nouvelle', 'Ajouter une intervention', 'principal', 'plus')) + (ETAT.pleins.length ? `<p class="note"><a href="#/gasoil">Voir mes dépenses de gasoil : ${fmtEuro(bilanCarburant(ETAT).total)}</a></p>` : '');
  const ans = Object.keys(b.annees).map(Number), annees = []; for (let a = Math.min(...ans); a <= Math.max(...ans); a++) annees.push(a);
  const maxA = Math.max(...Object.values(b.annees), 1), cats = Object.entries(b.categories).filter(c => c[1]).sort((x, y) => y[1] - x[1]), maxC = Math.max(...cats.map(c => c[1]), 1);
  const partage = (t, x) => { const s = x.reduce((n, y) => n + Math.max(0, y[1]), 0) || 1; return `<section><h2>${t}</h2><div class="empile" aria-hidden="true">${x.map(([n, v, c]) => v > 0 ? `<span class="s${c}" style="flex:${v / s}" title="${n} : ${fmtEuro(v)}"></span>` : '').join('')}</div><dl class="legende">${x.map(([n, v, c]) => `<div><dt><i class="s${c}"></i>${n}</dt><dd>${fmtEuro(v)}</dd></div>`).join('')}</dl></section>`; };
  const g = bilanCarburant(ETAT);
  return entete('Dépenses') + `<p class="grand-total">${fmtEuro(b.total)}<span>dépensés en ${pluriel(ETAT.interventions.length, 'intervention', 'interventions')}</span></p>
  ${g.total ? `<dl class="fiche couts avec-gasoil"><div><dt>Entretien et réparations</dt><dd>${fmtEuro(b.total)}</dd></div><div><dt><a href="#/gasoil">Gasoil</a></dt><dd>${fmtEuro(g.total)}</dd></div><div class="total"><dt>Tout compris</dt><dd>${fmtEuro(b.total + g.total)}</dd></div></dl>` : ''}
  <section><h2>Par année</h2><div class="colonnes-an" tabindex="0" role="group" aria-label="Dépenses par année">${annees.map(a => `<div class="an" title="${a} : ${fmtEuro(b.annees[a] || 0)}"><span class="val">${b.annees[a] ? milliers(Math.round(b.annees[a])) + '\u00a0€' : '0\u00a0€'}</span><span class="col" style="height:${Math.max(0, (b.annees[a] || 0) / maxA * 150)}px"></span><span>${a}</span></div>`).join('')}</div></section>
  <div class="colonnes">${partage('Pièces et main-d’œuvre', [['Pièces', b.pieces, 1], ['Main-d’œuvre', b.mainOeuvre, 2], ...(b.autre ? [[b.autre < 0 ? 'Remises' : 'Autres ou non détaillé', b.autre, 3]] : [])])}${partage('Entretiens et réparations', [['Entretiens', b.entretien, 1], ['Réparations', b.reparation, 2]])}</div>
  <section><h2>Par catégorie</h2><div class="barres">${cats.length ? cats.map(([c, v]) => `<div title="${esc(nomCategorie(c))} : ${fmtEuro(v)}"><span>${esc(nomCategorie(c))}</span><b>${fmtEuro(v)}</b><i style="width:${Math.max(0, v / maxC * 100)}%"></i></div>`).join('') : '<p class="note">Aucun montant saisi.</p>'}</div></section>`;
}

/* ---------- Véhicule ---------- */
function ecranVehicule() {
  const v = ETAT.vehicule, r = [...ETAT.km].sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km);
  return entete('Fiche du véhicule') + `<form id="form-vehicule" novalidate autocomplete="off"><div class="grille">${champ('marque', 'Marque', v.marque)}${champ('modele', 'Modèle', v.modele)}${champ('annee', 'Année', v.annee, 'inputmode="numeric"')}${champ('motorisation', 'Motorisation', v.motorisation)}${champ('carburant', 'Carburant', v.carburant)}${champ('immatriculation', 'Immatriculation', v.immatriculation, 'autocapitalize="characters" spellcheck="false"')}${champ('vin', 'Numéro VIN', v.vin, 'maxlength="17" autocapitalize="characters" spellcheck="false"', '17 caractères, case E de la carte grise.')}${zone('infos', 'Informations complémentaires', v.infos, 'placeholder="Pneus, rehausse, équipements…"')}</div><div class="barre"><button class="btn principal" type="submit">${icone('ok')}Enregistrer la fiche</button></div></form>
  <section><h2>Kilométrage</h2><p class="km-texte">${fmtKm(kmActuel(ETAT))}</p>${btn('km', 'Ajouter un relevé', '', 'plus')}${r.length ? `<div class="liste releves">${r.map(x => `<div class="ligne"><div><strong>${fmtKm(x.km)}</strong><span>${fmtDate(x.date)}</span></div><button type="button" class="btn-icone" data-action="supprimer-km" data-id="${esc(x.id)}" aria-label="Supprimer le relevé du ${fmtDate(x.date)}">${icone('corbeille')}</button></div>`).join('')}</div>` : ''}<p class="note">Le kilométrage de chaque intervention et de chaque plein est pris en compte automatiquement.</p></section>`;
}

/* ---------- Sauvegardes, aide, plus ---------- */
function ecranSauvegardes() {
  const s = ETAT.sauvegarde;
  return entete('Sauvegardes') + `<div class="alerte"><p><strong>Tes données restent sur cet appareil.</strong> Ton téléphone et ton ordinateur ne se synchronisent pas tout seuls. Pour passer de l’un à l’autre, crée une sauvegarde ici, envoie-la sur l’autre appareil (iCloud Drive, AirDrop, e-mail, clé USB) puis importe-la.</p></div>
  <section><h2>Sauvegarder</h2><p>${s.le ? `Dernière sauvegarde : ${new Date(s.le).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.` : 'Aucune sauvegarde pour l’instant.'} ${s.modifs ? 'Des changements ne sont pas encore sauvegardés.' : s.le ? 'Tout est sauvegardé.' : ''}</p><p class="note">Un seul fichier contient les interventions, les pleins, les échéances, les factures, les photos et les PDF.</p>${btn('sauvegarder', 'Créer une sauvegarde complète', 'principal', 'sauvegardes')}</section>
  <section><h2>Restaurer ou transférer</h2><p>Choisis un fichier <b>.patrol</b>. Tu verras son contenu avant de confirmer.</p><label class="btn">${icone('documents')}Importer une sauvegarde<input type="file" data-fichier="sauvegarde"></label></section>
  <section><h2>Stockage de cet appareil</h2><p id="stockage" class="note">Calcul…</p></section>
  <section><h2>Tableau de l’historique</h2><p class="note">Un tableau à ouvrir dans Excel ou Numbers. Il ne remplace pas la sauvegarde.</p>${btn('csv', 'Exporter en CSV')}</section><p class="note">Version ${VERSION_APP}</p>`;
}
const ecranPlus = () => entete('Plus') + `<div class="liste">${MENU.filter(m => DANS_PLUS.includes(m[0])).map(([c, i, n]) => `<a class="ligne ligne-plus" href="#/${c}">${icone(i)}<strong>${n}</strong>${icone('droite')}</a>`).join('')}</div>`;
const ecranAide = () => entete('Aide') + `<div class="guide">${AIDE_HTML}</div>`;
