/* ============================================================
   sauvegarde.js : export et import complets
   Le fichier .patrol est une archive ZIP standard (renommable en .zip) :
     donnees.json     toutes les données
     historique.csv   l'historique lisible dans Excel
     gasoil.csv       les pleins
     fichiers/...     factures, photos et PDF d'origine
   ============================================================ */
'use strict';

const FORMAT_SAUVEGARDE = 2   /* 2 : ajout des pleins de gasoil. Les sauvegardes du format 1 restent lisibles. */;
const TABLE_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(o) { let c = 0xFFFFFFFF; for (let i = 0; i < o.length; i++) c = TABLE_CRC[(c ^ o[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

/* ---------- Écriture ZIP (sans compression : photos et PDF le sont déjà) ---------- */
class EcrivainZip {
  constructor() { this.morceaux = []; this.index = []; this.position = 0; }
  ajouter(nom, octets) {
    const n = new TextEncoder().encode(nom), crc = crc32(octets), d = new Date();
    const heure = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1;
    const jour = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    const e = new DataView(new ArrayBuffer(30));
    e.setUint32(0, 0x04034b50, true); e.setUint16(4, 20, true); e.setUint16(6, 0x0800, true);
    e.setUint16(10, heure, true); e.setUint16(12, jour, true); e.setUint32(14, crc, true);
    e.setUint32(18, octets.length, true); e.setUint32(22, octets.length, true); e.setUint16(26, n.length, true);
    this.index.push({ n, crc, taille: octets.length, pos: this.position, heure, jour });
    this.morceaux.push(new Blob([e.buffer, n, octets]));
    this.position += 30 + n.length + octets.length;
    if (this.position > 0xFFFFFFF0) throw new Error('La sauvegarde dépasse 4 Go. Supprime des documents volumineux.');
  }
  terminer() {
    const debut = this.position; let taille = 0;
    for (const f of this.index) {
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(12, f.heure, true); c.setUint16(14, f.jour, true); c.setUint32(16, f.crc, true);
      c.setUint32(20, f.taille, true); c.setUint32(24, f.taille, true); c.setUint16(28, f.n.length, true); c.setUint32(42, f.pos, true);
      this.morceaux.push(c.buffer, f.n); taille += 46 + f.n.length;
    }
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, this.index.length, true); fin.setUint16(10, this.index.length, true);
    fin.setUint32(12, taille, true); fin.setUint32(16, debut, true);
    this.morceaux.push(fin.buffer);
    return new Blob(this.morceaux, { type: 'application/octet-stream' });
  }
}

/* ---------- Lecture ZIP (accepte aussi une archive recompressée) ---------- */
async function ouvrirZip(fichier) {
  const illisible = () => new Error('Ce fichier n’est pas une sauvegarde lisible. Il est peut-être incomplet ou d’un autre type.');
  const lire = async (a, b) => new DataView(await fichier.slice(a, b).arrayBuffer());
  const debutFin = Math.max(0, fichier.size - 65557), q = await lire(debutFin, fichier.size);
  let p = q.byteLength - 22;
  while (p >= 0 && q.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw illisible();
  const nb = q.getUint16(p + 10, true), tailleIdx = q.getUint32(p + 12, true), posIdx = q.getUint32(p + 16, true);
  if (posIdx + tailleIdx > fichier.size) throw illisible();
  const c = await lire(posIdx, posIdx + tailleIdx), entrees = new Map();
  for (let i = 0, o = 0; i < nb; i++) {
    if (o + 46 > c.byteLength || c.getUint32(o, true) !== 0x02014b50) throw illisible();
    const ln = c.getUint16(o + 28, true);
    const nom = new TextDecoder().decode(new Uint8Array(c.buffer, o + 46, ln));
    entrees.set(nom, { methode: c.getUint16(o + 10, true), crc: c.getUint32(o + 16, true), csize: c.getUint32(o + 20, true), pos: c.getUint32(o + 42, true) });
    o += 46 + ln + c.getUint16(o + 30, true) + c.getUint16(o + 32, true);
  }
  return {
    noms: [...entrees.keys()],
    async octets(nom) {
      const f = entrees.get(nom);
      if (!f) throw new Error('Pièce absente de la sauvegarde : ' + nom);
      const e = await lire(f.pos, f.pos + 30), d = f.pos + 30 + e.getUint16(26, true) + e.getUint16(28, true);
      let b = fichier.slice(d, d + f.csize);
      if (f.methode === 8) b = await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
      else if (f.methode !== 0) throw illisible();
      const o = new Uint8Array(await b.arrayBuffer());
      if (crc32(o) !== f.crc) throw new Error('La sauvegarde est abîmée (' + nom + '). Rien n’a été modifié.');
      return o;
    }
  };
}

/* ---------- Export ---------- */
const celluleCsv = v => {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@]/.test(s) && !/^-?[\d,]+$/.test(s)) s = "'" + s;   // évite qu'Excel l'interprète comme une formule
  return '"' + s.replace(/"/g, '""') + '"';
};
function csvHistorique(etat) {
  const lignes = [['Date', 'Kilométrage', 'Catégorie', 'Nature', 'Intervention', 'Description', 'Pièces', 'Coût pièces', 'Main-d’œuvre', 'Total', 'Réalisé par', 'Commentaires']];
  for (const i of triRecent(etat.interventions)) {
    const c = couts(i);
    lignes.push([fmtDate(i.date), i.km, nomCategorie(i.categorie), i.nature === 'entretien' ? 'Entretien' : 'Réparation', i.titre, i.description,
      (i.pieces || []).map(p => [p.nom, p.marque, p.reference && 'réf. ' + p.reference, 'x' + fmtNombre(p.quantite == null ? 1 : p.quantite) + (p.unite ? ' ' + p.unite : '')].filter(Boolean).join(' ')).join(' | '),
      fmtNombre(c.pieces), fmtNombre(c.mainOeuvre), fmtNombre(c.total), i.garage, i.commentaires]);
  }
  return '\ufeff' + lignes.map(l => l.map(celluleCsv).join(';')).join('\r\n');
}
const nomSur = s => String(s || 'fichier').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\- ]+/g, '_').slice(-80);

async function creerSauvegarde(progression = () => {}) {
  await BD.charger();
  const zip = new EcrivainZip(), txt = new TextEncoder(), docs = [], manquants = [];
  let n = 0;
  for (const d of ETAT.docs) {
    const f = await BD.lire('fichiers', s => s.get(d.id));
    if (!f) manquants.push(d.nom);
    else {
      const chemin = `fichiers/${d.id}__${nomSur(d.nom)}`;
      zip.ajouter(chemin, new Uint8Array(f.octets));
      docs.push({ ...d, chemin });
    }
    progression(++n, ETAT.docs.length);
  }
  const { sauvegarde, ...etat } = ETAT;
  zip.ajouter('historique.csv', txt.encode(csvHistorique(ETAT)));
  zip.ajouter('gasoil.csv', txt.encode('\ufeff' + [['Date', 'Kilométrage', 'Litres', 'Total', 'Plein complet', 'Station'], ...triPleins(ETAT.pleins).map(p => [fmtDate(p.date), p.km, fmtNombre(p.litres), fmtNombre(p.total), p.complet ? 'oui' : 'non', p.station])].map(l => l.map(celluleCsv).join(';')).join('\r\n')));
  zip.ajouter('donnees.json', txt.encode(JSON.stringify({
    application: 'carnet-patrol', format: FORMAT_SAUVEGARDE, version: VERSION_APP, creeLe: Date.now(), ...etat, docs
  }, null, 1)));
  const d = new Date();
  return { blob: zip.terminer(), nom: `sauvegarde-patrol-${isoDate(d)}-${deux(d.getHours())}h${deux(d.getMinutes())}.patrol`, manquants };
}

/* ---------- Import ---------- */
async function lireSauvegarde(fichier) {
  const zip = await ouvrirZip(fichier);
  const nomJson = zip.noms.find(n => /(^|\/)donnees\.json$/.test(n) && !n.startsWith('__MACOSX'));
  if (!nomJson) throw new Error('Ce fichier ne contient pas de carnet d’entretien.');
  let data;
  try { data = JSON.parse(new TextDecoder().decode(await zip.octets(nomJson))); }
  catch (e) { throw e instanceof SyntaxError ? new Error('Les données de cette sauvegarde sont illisibles.') : e; }
  if (data.application !== 'carnet-patrol') throw new Error('Cette sauvegarde vient d’une autre application.');
  if (data.format > FORMAT_SAUVEGARDE) throw new Error('Cette sauvegarde vient d’une version plus récente. Mets d’abord l’application à jour.');
  if (data.format === 1 && !data.pleins) data.pleins = [];
  for (const t of [...TABLES, 'supprimes']) if (!Array.isArray(data[t]) || data[t].some(x => !x || typeof x.id !== 'string')) throw new Error('Les données de cette sauvegarde sont incomplètes.');
  if (data.pleins.some(p => !/^\d{4}-\d\d-\d\d$/.test(p.date) || !(p.litres > 0) || typeof p.total !== 'number')) throw new Error('Un plein de gasoil de cette sauvegarde est illisible.');
  if (data.interventions.some(i => !/^\d{4}-\d\d-\d\d$/.test(i.date) || typeof i.km !== 'number')) throw new Error('Une intervention de cette sauvegarde est illisible.');
  const racine = nomJson.slice(0, -'donnees.json'.length);
  return { data, zip, octets: d => zip.octets(racine + d.chemin) };
}

/* mode 'remplacer' : le carnet devient identique à la sauvegarde.
   mode 'fusionner' : on garde des deux côtés la version la plus récente de chaque fiche. */
async function restaurer(sauv, mode, progression = () => {}) {
  const { data } = sauv;
  await BD.charger();
  const vus = new Set(await BD.lire('fichiers', s => s.getAllKeys()));
  const ici = {}, final = {}, suppr = new Map();
  for (const t of TABLES) ici[t] = new Map(ETAT[t].map(x => [x.id, x]));
  if (mode === 'remplacer') {
    for (const t of TABLES) final[t] = data[t];
    for (const x of data.supprimes) suppr.set(x.id, x);
  } else {
    for (const x of [...ETAT.supprimes, ...data.supprimes]) if (!suppr.has(x.id) || suppr.get(x.id).le < x.le) suppr.set(x.id, x);
    for (const t of TABLES) {
      const m = new Map(ici[t]);
      for (const x of data[t]) { const y = m.get(x.id); if (!y || (x.majLe || 0) > (y.majLe || 0)) m.set(x.id, x); }
      for (const [id, x] of m) { const s = suppr.get(id); if (s && s.le >= (x.majLe || 0)) m.delete(id); else if (s) suppr.delete(id); }
      final[t] = [...m.values()];
    }
  }
  /* 1) Les pièces jointes d'abord, une par une : rien d'existant n'est touché. */
  const aCopier = data.docs.filter(d => !vus.has(d.id) && final.docs.some(x => x.id === d.id)), ajoutes = [];
  try {
    let n = 0;
    for (const d of aCopier) {
      const o = await sauv.octets(d);
      await BD.ecrire(['fichiers'], s => s('fichiers').put({ id: d.id, octets: o.buffer, type: d.type }));
      ajoutes.push(d.id); progression(++n, aCopier.length);
    }
    /* 2) Puis toutes les fiches en une seule opération tout-ou-rien. */
    const garder = new Set(final.docs.map(d => d.id));
    const veh = mode === 'remplacer' || (data.vehicule.majLe || 0) > (ETAT.vehicule.majLe || 0) ? data.vehicule : ETAT.vehicule;
    await BD.ecrire([...TABLES, 'fichiers', 'supprimes', 'kv'], s => {
      for (const t of TABLES) { s(t).clear(); for (const x of final[t]) { const { chemin, ...y } = x; s(t).put(y); } }
      s('supprimes').clear(); for (const x of suppr.values()) s('supprimes').put(x);
      for (const id of [...vus, ...ajoutes]) if (!garder.has(id)) s('fichiers').delete(id);
      s('kv').put({ ...VEHICULE_DEFAUT, ...veh, cle: 'vehicule' });
      s('kv').put(mode === 'remplacer' ? { cle: 'sauvegarde', le: data.creeLe, modifs: 0 } : { ...ETAT.sauvegarde, cle: 'sauvegarde', modifs: (ETAT.sauvegarde.modifs || 0) + 1 });
    });
  } catch (e) {
    if (ajoutes.length) await BD.ecrire(['fichiers'], s => ajoutes.forEach(id => s('fichiers').delete(id))).catch(() => {});
    throw e;
  }
  await BD.charger(); BD.prevenir();
}
