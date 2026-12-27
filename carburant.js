/* ============================================================
   carburant.js : pleins de gasoil, consommation et coût
   ============================================================ */
'use strict';

const triPleins = l => [...l].sort((a, b) => a.date.localeCompare(b.date) || (a.km || 0) - (b.km || 0) || (a.creeLe || 0) - (b.creeLe || 0));

/* Consommation de plein complet à plein complet. Les pleins partiels s'ajoutent
   au suivant ; un plein oublié interrompt le calcul au lieu de le fausser. */
function bilanCarburant(etat) {
  const l = triPleins(etat.pleins), b = { total: 0, litres: 0, litresPayes: 0, annees: {}, mois: {}, conso: {}, km: 0, litresConso: 0, coutConso: 0 };
  let depart = null, litres = 0, cout = 0;
  for (const p of l) {
    b.total += p.total; b.litres += p.litres;
    b.annees[p.date.slice(0, 4)] = (b.annees[p.date.slice(0, 4)] || 0) + p.total;
    b.mois[p.date.slice(0, 7)] = (b.mois[p.date.slice(0, 7)] || 0) + p.total;
    if (p.oubli) { depart = null; litres = 0; cout = 0; }
    litres += p.litres; cout += p.total;
    if (p.complet && p.km != null) {
      if (depart != null && p.km > depart) {
        b.conso[p.id] = litres / (p.km - depart) * 100;
        b.km += p.km - depart; b.litresConso += litres; b.coutConso += cout;
      }
      depart = p.km; litres = 0; cout = 0;
    }
  }
  b.total = arrondi(b.total); b.moyenne = b.km ? b.litresConso / b.km * 100 : null; b.pour100 = b.km ? b.coutConso / b.km * 100 : null;
  b.prixMoyen = b.litres ? b.total / b.litres : null;
  return b;
}
const fmtDec = (n, d = 1) => n.toFixed(d).replace('.', ',');
const fmtConso = n => fmtDec(n) + '\u00a0L/100\u00a0km';

function ecranGasoil() {
  const b = bilanCarburant(ETAT), l = triPleins(ETAT.pleins).reverse(), an = aujourdhui().slice(0, 4);
  const ajout = `<div class="barre">${lienBtn('#/gasoil/nouveau', 'Ajouter un plein', 'principal', 'plus')}</div>`;
  if (!l.length) return entete('Gasoil') + ajout + vide('Note chaque plein avec le kilométrage : le carnet calcule ta consommation, tes dépenses et met à jour tes échéances d’entretien.');
  const mois = []; const d = new Date(); d.setDate(1);
  for (let n = 11; n >= 0; n--) mois.push(isoDate(new Date(d.getFullYear(), d.getMonth() - n, 1)).slice(0, 7));
  const max = Math.max(...mois.map(m => b.mois[m] || 0), 1), nomMois = m => versDate(m + '-01').toLocaleDateString('fr-FR', { month: 'short' });
  let h = '', a = '';
  for (const p of l) {
    if (p.date.slice(0, 4) !== a) { h += `${a ? '</div>' : ''}<h2>${a = p.date.slice(0, 4)}<span class="total-an">${fmtEuro(b.annees[a])}</span></h2><div class="liste">`; }
    h += `<a class="ligne" href="#/gasoil/${esc(p.id)}"><div><strong>${fmtDate(p.date)}</strong><span>${fmtDec(p.litres, 2)}\u00a0L à ${fmtDec(p.total / p.litres, 3)}\u00a0€/L</span><small>${[p.km != null && fmtKm(p.km), p.station && esc(p.station), !p.complet && 'plein partiel'].filter(Boolean).join(', ')}</small>${b.conso[p.id] ? `<small class="conso">${fmtConso(b.conso[p.id])}</small>` : ''}</div><b class="montant">${fmtEuro(p.total)}</b></a>`;
  }
  return entete('Gasoil') + ajout + `<dl class="chiffres quatre"><div><dt>Dépensé en ${an}</dt><dd>${fmtEuro(b.annees[an] || 0)}</dd></div><div><dt>Depuis le début</dt><dd>${fmtEuro(b.total)}</dd></div>
    <div><dt>Consommation moyenne</dt><dd>${b.moyenne ? fmtConso(b.moyenne) : 'Bientôt'}</dd></div><div><dt>Coût aux 100 km</dt><dd>${b.pour100 ? fmtEuro(b.pour100) : 'Bientôt'}</dd></div></dl>
    ${b.moyenne ? '' : '<p class="note">La consommation s’affichera après deux pleins complets avec leur kilométrage.</p>'}
    <section><h2>12 derniers mois</h2><div class="colonnes-an mois" tabindex="0" role="group" aria-label="Dépenses de gasoil par mois">${mois.map(m => `<div class="an" title="${nomMois(m)} ${m.slice(0, 4)} : ${fmtEuro(b.mois[m] || 0)}"><span class="val">${b.mois[m] ? milliers(Math.round(b.mois[m])) + '\u00a0€' : ''}</span><span class="col" style="height:${(b.mois[m] || 0) / max * 130}px"></span><span>${nomMois(m)}</span></div>`).join('')}</div></section>
    <section class="pleins">${h}</div></section>`;
}
function ecranFormPlein(id) {
  const neuf = id === 'nouveau', p = neuf ? { date: aujourdhui(), complet: true } : ETAT.pleins.find(x => x.id === id);
  if (!p) return entete('Plein introuvable', '', '#/gasoil') + vide('Ce plein a été supprimé.');
  const km = kmActuel(ETAT), n = (v, d) => v == null ? '' : d ? fmtDec(v, d) : String(v);
  return entete(neuf ? 'Nouveau plein' : 'Modifier le plein', '', '#/gasoil') + `<form id="form-plein" data-id="${neuf ? '' : esc(id)}" novalidate autocomplete="off"><div class="grille">
    ${champ('date', 'Date', p.date, `type="date" max="${aujourdhui()}"`)}${champ('km', 'Kilométrage au compteur', n(p.km), 'inputmode="numeric"', km == null ? '' : `Dernier relevé : ${fmtKm(km)}`)}
    ${champ('litres', 'Litres', n(p.litres, p.litres && 2), 'inputmode="decimal"')}${champ('total', 'Total payé (€)', n(p.total, p.total && 2), 'inputmode="decimal"')}
    ${champ('prixLitre', 'Prix au litre (€)', p.litres ? fmtDec(p.total / p.litres, 3) : '', 'inputmode="decimal"', 'Remplis deux cases sur trois, la dernière se calcule.')}${champ('station', 'Station', p.station, 'list="liste-stations"')}
    <datalist id="liste-stations">${[...new Set(ETAT.pleins.map(x => x.station).filter(Boolean))].map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    <div class="coches large"><label><input type="checkbox" name="complet"${p.complet ? ' checked' : ''}><span>Réservoir rempli complètement</span></label><label><input type="checkbox" name="oubli"${p.oubli ? ' checked' : ''}><span>J’ai oublié de noter un plein avant celui-ci</span></label></div></div>
    <p class="erreur" id="erreur-form" role="alert"></p><div class="barre"><button class="btn principal" type="submit">${icone('ok')}Enregistrer</button>${neuf ? '' : btn('supprimer-plein', 'Supprimer', 'danger', 'corbeille', id)}</div></form>`;
}
/* Calcule la troisième valeur à partir des deux autres (la plus anciennement modifiée est recalculée). */
let ordrePlein = [];
function calculerPlein(form, nom) {
  const c = ['litres', 'total', 'prixLitre'];
  if (!c.includes(nom)) return;
  ordrePlein = [...ordrePlein.filter(x => x !== nom), nom];
  const v = {}; for (const k of c) { const x = lireNombre(form.elements[k].value); v[k] = x > 0 ? x : null; }
  const autres = c.filter(k => k !== nom), cible = autres.find(k => v[k] == null) || autres.sort((a, b) => ordrePlein.indexOf(a) - ordrePlein.indexOf(b))[0];
  if (c.some(k => k !== cible && v[k] == null)) return;
  form.elements[cible].value = cible === 'litres' ? fmtDec(v.total / v.prixLitre, 2) : cible === 'total' ? fmtDec(v.litres * v.prixLitre, 2) : fmtDec(v.total / v.litres, 3);
}
async function enregistrerPlein(form) {
  const t = k => form.elements[k].value.trim(), id = form.dataset.id, ancien = ETAT.pleins.find(x => x.id === id);
  form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
  if (!t('date') || t('date') > aujourdhui()) return signaler(form, 'date', 'Choisis une date qui n’est pas dans le futur.');
  const km = lireKm(t('km')), litres = lireNombre(t('litres')), total = lireNombre(t('total'));
  if (Number.isNaN(km)) return signaler(form, 'km', 'Indique le kilométrage en chiffres, par exemple 185000.');
  if (!(litres > 0)) return signaler(form, 'litres', 'Indique le nombre de litres.');
  if (!(total > 0)) return signaler(form, 'total', 'Indique le montant payé.');
  const souci = km == null ? null : incoherenceKm(ETAT, t('date'), km, id);
  if (souci && !await confirmer('Vérifie le kilométrage', `${esc(souci)} Tu as saisi ${fmtKm(km)} au ${fmtDate(t('date'))}.`, 'Enregistrer quand même', '')) return;
  if (km == null && !await confirmer('Enregistrer sans kilométrage ?', 'La dépense sera comptée, mais pas la consommation, et tes échéances d’entretien ne seront pas mises à jour.', 'Enregistrer sans', '')) return;
  await BD.appliquer({ mettre: { pleins: [{ ...(ancien || { id: nouvelId() }), date: t('date'), km, litres, total: arrondi(total), station: t('station'), complet: form.elements.complet.checked, oubli: form.elements.oubli.checked }] } });
  message('Plein enregistré.'); aller('#/gasoil');
}
