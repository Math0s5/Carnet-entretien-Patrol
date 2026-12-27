/* ============================================================
   rapports.js : images, comptes rendus PDF, affichage et impression des PDF
   ============================================================ */
'use strict';

const scriptsCharges = {};
function chargerScript(src) {
  return scriptsCharges[src] || (scriptsCharges[src] = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok;
    s.onerror = () => { delete scriptsCharges[src]; s.remove(); ko(new Error('Le module ' + src + ' n’a pas pu être chargé.')); };
    document.head.append(s);
  }));
}

/* ---------- Images ---------- */
function decoderImage(blob) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(blob), img = new Image();
    img.onload = () => { ok(img); setTimeout(() => URL.revokeObjectURL(url), 10000); };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
    img.src = url;
  });
}
function dessiner(img, maxi) {
  const r = Math.min(1, maxi / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * r)); c.height = Math.max(1, Math.round(img.naturalHeight * r));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const canvasVersBlob = (c, q) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('Conversion impossible')), 'image/jpeg', q));

/* Prépare un fichier choisi : une photo lourde est ramenée à 2600 px (lisible et légère),
   un PDF ou autre document est conservé tel quel. */
async function preparerFichier(file, type) {
  let blob = file, nom = file.name || 'document', vignette = null;
  let mime = file.type || (/\.pdf$/i.test(nom) ? 'application/pdf' : 'application/octet-stream');
  if (/^image\//.test(mime) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(nom)) {
    try {
      const img = await decoderImage(file);
      if (file.size > 1500000 || !/^image\/(jpeg|png)$/.test(mime)) {
        const b = await canvasVersBlob(dessiner(img, 2600), 0.87);
        if (b.size < file.size || mime !== 'image/jpeg') { blob = b; mime = 'image/jpeg'; nom = nom.replace(/\.\w+$/, '') + '.jpg'; }
      }
      vignette = dessiner(img, 480).toDataURL('image/jpeg', 0.72);
    } catch (e) { /* format non affichable ici : l'original est gardé intact */ }
  }
  const octets = await blob.arrayBuffer();
  if (!octets.byteLength) throw new Error(`« ${nom} » est vide ou inaccessible.`);
  return { doc: { id: nouvelId(), type: mime, genre: type, nom, taille: octets.byteLength, vignette, date: aujourdhui() }, octets };
}

/* ---------- Génération PDF ---------- */
async function moduleJsPdf() { await chargerScript('lib-jspdf.js'); await chargerScript('lib-autotable.js'); return window.jspdf.jsPDF; }

const PLUS_CP1252 = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
/* Les polices PDF standard couvrent le français ; le reste (émojis…) est retiré proprement. */
const pdfTxt = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/\t/g, '  ').replace(/\r/g, '')
  .replace(/[^\n]/gu, c => (c.codePointAt(0) < 256 && c >= ' ') || PLUS_CP1252.includes(c) ? c : '');

const MARGE = 15, LARG = 210, HAUT = 297, ROUGE = [190, 30, 38], ENCRE = [32, 35, 38], GRIS = [105, 110, 115];

class Rapport {
  constructor(JsPDF, titre, sousTitre) {
    this.d = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
    this.d.setProperties({ title: pdfTxt(titre), creator: 'Carnet Patrol' });
    const d = this.d;
    d.setFillColor(...ENCRE); d.rect(0, 0, LARG, 34, 'F');
    d.setFillColor(...ROUGE); d.rect(0, 34, LARG, 1.6, 'F');
    d.setTextColor(255); d.setFont('helvetica', 'bold');
    let t = 18; d.setFontSize(t);
    while (d.getTextWidth(pdfTxt(titre)) > LARG - 2 * MARGE && t > 11) d.setFontSize(--t);
    d.text(d.splitTextToSize(pdfTxt(titre), LARG - 2 * MARGE)[0], MARGE, 16);
    d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(205); d.text(pdfTxt(sousTitre), MARGE, 25);
    this.y = 45;
  }
  place(h) { if (this.y + h > HAUT - 20) { this.d.addPage(); this.y = 20; } }
  titre(t) {
    this.place(20); const d = this.d;
    d.setFont('helvetica', 'bold'); d.setFontSize(12.5); d.setTextColor(...ENCRE); d.text(pdfTxt(t), MARGE, this.y);
    d.setDrawColor(205); d.setLineWidth(0.2); d.line(MARGE, this.y + 2, LARG - MARGE, this.y + 2); this.y += 8;
  }
  texte(t) {
    const d = this.d; d.setFont('helvetica', 'normal'); d.setFontSize(10.5); d.setTextColor(...ENCRE);
    for (const l of d.splitTextToSize(pdfTxt(t), LARG - 2 * MARGE)) { this.place(6); d.setFont('helvetica', 'normal'); d.setFontSize(10.5); d.setTextColor(...ENCRE); d.text(l, MARGE, this.y); this.y += 5.1; }
    this.y += 4;
  }
  table(tete, corps, options = {}) {
    this.d.autoTable({
      startY: this.y - 4.5, head: tete ? [tete.map(pdfTxt)] : undefined, body: corps.map(l => l.map(pdfTxt)),
      margin: { left: MARGE, right: MARGE, top: 20, bottom: 20 }, theme: 'plain', rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 1.9, textColor: ENCRE, lineColor: [218, 218, 218], lineWidth: { bottom: 0.2 }, overflow: 'linebreak' },
      headStyles: { fillColor: [238, 239, 240], fontStyle: 'bold' }, ...options
    });
    this.y = this.d.lastAutoTable.finalY + 9;
  }
  fiche(paires) { this.table(null, paires.filter(p => p[1]), { columnStyles: { 0: { cellWidth: 52, textColor: GRIS }, 1: { fontStyle: 'bold' } } }); }
  async photos(docs) {
    const w = (LARG - 2 * MARGE - 8) / 2, hMax = 78; let col = 0, hLigne = 0, premier = true;
    for (const doc of docs) {
      let c; try { c = dessiner(await decoderImage(await BD.blob(doc.id)), 1400); } catch (e) { continue; }
      const r = Math.min(w / c.width, hMax / c.height), lw = c.width * r, lh = c.height * r;
      if (premier) { this.place(18 + lh); this.titre('Photos'); premier = false; }
      if (col === 0) { this.place(lh + 10); hLigne = 0; }
      else if (this.y + lh + 10 > HAUT - 20) { this.y += hLigne + 10; col = 0; hLigne = 0; this.place(lh + 10); }
      const x = MARGE + col * (w + 8);
      this.d.addImage(c.toDataURL('image/jpeg', 0.82), 'JPEG', x, this.y, lw, lh);
      this.d.setFont('helvetica', 'normal'); this.d.setFontSize(9); this.d.setTextColor(...GRIS);
      this.d.text(pdfTxt(nomTypeDoc(doc.genre)), x, this.y + lh + 4.5);
      hLigne = Math.max(hLigne, lh);
      if (col === 1) { this.y += hLigne + 10; col = 0; } else col = 1;
    }
    if (col === 1) this.y += hLigne + 10;
  }
  terminer(pied) {
    const d = this.d, n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      d.setPage(i); d.setFont('helvetica', 'normal'); d.setFontSize(8.5); d.setTextColor(...GRIS);
      d.text(pdfTxt(pied), MARGE, HAUT - 9); d.text(`Page ${i} / ${n}`, LARG - MARGE, HAUT - 9, { align: 'right' });
    }
    return d.output('blob');
  }
}
const nomVehicule = v => [v.marque, v.modele].filter(Boolean).join(' ');
const ficheVehicule = (v, km) => [['Véhicule', nomVehicule(v)], ['Année', v.annee], ['Motorisation', v.motorisation], ['Carburant', v.carburant],
  ['Immatriculation', v.immatriculation], ['Numéro VIN', v.vin], ['Kilométrage actuel', km]];

async function pdfIntervention(i) {
  const JsPDF = await moduleJsPdf(), v = ETAT.vehicule, c = couts(i);
  const docs = ETAT.docs.filter(d => d.interventionId === i.id);
  const r = new Rapport(JsPDF, i.titre, `Compte rendu d’intervention du ${fmtDate(i.date)}`);
  r.titre('Véhicule'); r.fiche(ficheVehicule(v));
  r.titre('Intervention');
  r.fiche([['Date', fmtDate(i.date)], ['Kilométrage', fmtKm(i.km)], ['Type', `${nomCategorie(i.categorie)} (${i.nature === 'entretien' ? 'entretien' : 'réparation'})`], ['Réalisée par', i.garage]]);
  if (i.description) { r.titre('Travaux effectués'); r.texte(i.description); }
  if ((i.pieces || []).length) {
    r.titre('Pièces et fournitures');
    r.table(['Désignation', 'Marque', 'Référence', 'Quantité', 'Prix unitaire', 'Total'],
      i.pieces.map(p => [p.nom, p.marque, p.reference, fmtNombre(p.quantite == null ? 1 : p.quantite) + (p.unite ? ' ' + p.unite : ''), p.prix == null ? '' : fmtEuro(p.prix), p.prix == null ? '' : fmtEuro(totalPiece(p))]),
      { columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } }, didParseCell: h => { if (h.section === 'head' && h.column.index > 2) h.cell.styles.halign = 'right'; } });
  }
  r.titre('Coûts');
  const lignes = [['Pièces', fmtEuro(c.pieces)], ['Main-d’œuvre', fmtEuro(c.mainOeuvre)]];
  if (c.autre) lignes.push([c.autre < 0 ? 'Remise' : 'Autres frais ou non détaillé', fmtEuro(c.autre)]);
  lignes.push(['Total', fmtEuro(c.total)]);
  r.table(null, lignes, { columnStyles: { 1: { halign: 'right' } }, didParseCell: h => { if (h.row.index === lignes.length - 1) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fontSize = 11.5; } } });
  if (i.commentaires) { r.titre('Observations'); r.texte(i.commentaires); }
  const suivi = ETAT.entretiens.filter(e => (i.entretienIds || []).includes(e.id)).map(e => analyserEntretien(e, ETAT)).filter(a => a.statut !== 'fait' && (a.echeanceKm != null || a.echeanceDate));
  if (suivi.length) { r.titre('Prochaines échéances'); r.table(['Entretien', 'Kilométrage', 'Date'], suivi.map(a => [a.e.nom, a.echeanceKm != null ? fmtKm(a.echeanceKm) : '', a.echeanceDate ? fmtDate(a.echeanceDate) : ''])); }
  const joints = docs.filter(d => !d.genre.startsWith('photo-') && d.genre !== 'compte-rendu');
  if (joints.length) { r.titre('Documents associés'); r.table(['Type', 'Fichier'], joints.map(d => [nomTypeDoc(d.genre), d.nom]), { columnStyles: { 0: { cellWidth: 52 } } }); }
  await r.photos(docs.filter(d => d.genre.startsWith('photo-') && d.vignette));
  return { blob: r.terminer(`${nomVehicule(v)}${v.immatriculation ? ' - ' + v.immatriculation : ''}`), nom: `${i.date} ${nomSur(i.titre).replace(/_/g, ' ').trim()} ${i.km} km.pdf` };
}

async function pdfGlobal() {
  const JsPDF = await moduleJsPdf(), v = ETAT.vehicule, b = bilanDepenses(ETAT);
  const l = triRecent(ETAT.interventions).reverse(), km = kmActuel(ETAT);
  const r = new Rapport(JsPDF, 'Historique mécanique complet', `${nomVehicule(v)}, édité le ${fmtDate(aujourdhui())}`);
  r.titre('Véhicule'); r.fiche([...ficheVehicule(v, km == null ? '' : fmtKm(km)), ['Informations', v.infos]]);
  r.titre('Synthèse');
  r.fiche([['Interventions', String(l.length)], ['Période', l.length ? `du ${fmtDate(l[0].date)} au ${fmtDate(l[l.length - 1].date)}` : ''], ['Total dépensé', fmtEuro(b.total)],
    ['Pièces', fmtEuro(b.pieces)], ['Main-d’œuvre', fmtEuro(b.mainOeuvre)], ['Autres ou non détaillé', b.autre ? fmtEuro(b.autre) : ''], ['Entretiens', fmtEuro(b.entretien)], ['Réparations', fmtEuro(b.reparation)]]);
  const droite = col => ({ columnStyles: { [col]: { halign: 'right' } }, didParseCell: h => { if (h.section === 'head' && h.column.index === col) h.cell.styles.halign = 'right'; } });
  if (l.length) {
    r.titre('Dépenses par année');
    r.table(['Année', 'Interventions', 'Montant'], Object.keys(b.annees).sort().map(a => [a, String(l.filter(i => i.date.startsWith(a)).length), fmtEuro(b.annees[a])]), droite(2));
    r.titre('Dépenses par catégorie');
    r.table(['Catégorie', 'Montant'], Object.entries(b.categories).sort((x, y) => y[1] - x[1]).map(([c, m]) => [nomCategorie(c), fmtEuro(m)]), droite(1));
    r.titre('Liste des interventions');
    r.table(['Date', 'Kilométrage', 'Intervention', 'Pièces remplacées', 'Montant'], l.map(i => [fmtDate(i.date), fmtKm(i.km),
      [i.titre, nomCategorie(i.categorie), i.garage].filter(Boolean).join('\n'),
      (i.pieces || []).map(p => [p.nom, p.marque, p.reference && `(réf. ${p.reference})`].filter(Boolean).join(' ')).join('\n'), fmtEuro(couts(i).total)]),
      { styles: { font: 'helvetica', fontSize: 8.8, cellPadding: 1.9, textColor: ENCRE, lineColor: [218, 218, 218], lineWidth: { bottom: 0.2 }, overflow: 'linebreak' },
        columnStyles: { 0: { cellWidth: 21 }, 1: { cellWidth: 24 }, 2: { cellWidth: 53 }, 4: { cellWidth: 25, halign: 'right' } }, didParseCell: h => { if (h.section === 'head' && h.column.index === 4) h.cell.styles.halign = 'right'; } });
  }
  const suivi = analyserTout(ETAT).filter(a => a.statut !== 'fait' && a.statut !== 'inconnu');
  if (suivi.length) {
    r.titre('Entretiens à prévoir');
    r.table(['Entretien', 'Échéance', 'État'], suivi.map(a => [a.e.nom, [a.echeanceKm != null && fmtKm(a.echeanceKm), a.echeanceDate && fmtDate(a.echeanceDate)].filter(Boolean).join(' ou '), NOM_STATUT[a.statut]]));
  }
  return { blob: r.terminer(nomVehicule(v)), nom: `Historique ${nomSur(nomVehicule(v))} ${aujourdhui()}.pdf` };
}

/* ---------- Affichage d'un PDF dans l'application ---------- */
async function ouvrirPdf(blob) {
  await chargerScript('lib-pdfjs.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib-pdfjs-worker.js';
  /* isEvalSupported:false = un PDF piégé ne peut pas exécuter de code. */
  return pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false, useSystemFonts: true }).promise;
}
async function pageVersCanvas(page, largeurPx) {
  const vp = page.getViewport({ scale: largeurPx / page.getViewport({ scale: 1 }).width }), c = document.createElement('canvas');
  c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
}
/* Les pages sont dessinées seulement quand elles deviennent visibles : une revue technique de 500 pages reste fluide. */
async function afficherPdf(blob, zone) {
  const pdf = await ouvrirPdf(blob), v1 = (await pdf.getPage(1)).getViewport({ scale: 1 });
  zone.innerHTML = '';
  const obs = new IntersectionObserver(l => l.forEach(async x => {
    const el = x.target;
    if (!x.isIntersecting) { if (el.firstChild && pdf.numPages > 8) { el.dataset.jeton = ''; el.innerHTML = ''; } return; }
    if (el.firstChild) return;
    const jeton = el.dataset.jeton = nouvelId();
    try {
      const page = await pdf.getPage(+el.dataset.page), t = page.getViewport({ scale: 1 });
      const c = await pageVersCanvas(page, Math.min(2200, Math.max(300, el.clientWidth) * Math.min(2, devicePixelRatio || 1)));
      if (el.dataset.jeton !== jeton) return;
      el.style.aspectRatio = `${t.width} / ${t.height}`; el.replaceChildren(c);
    } catch (e) { el.textContent = 'Page illisible'; }
  }), { rootMargin: '600px' });
  for (let n = 1; n <= pdf.numPages; n++) {
    const el = document.createElement('div');
    el.className = 'page-pdf'; el.dataset.page = n; el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Page ${n} sur ${pdf.numPages}`);
    el.style.aspectRatio = `${v1.width} / ${v1.height}`; zone.append(el); obs.observe(el);
  }
  return { pages: pdf.numPages, fermer: () => { obs.disconnect(); pdf.destroy(); } };
}

/* ---------- Impression : prépare les pages (PDF ou image), window.print() suit ---------- */
async function imprimerPret(blob) {
  const zone = document.getElementById('impression'), urls = [];
  zone.innerHTML = '';
  const ajouter = async b => {
    const p = document.createElement('div'), im = new Image(), u = URL.createObjectURL(b);
    urls.push(u); p.className = 'page-impression'; im.src = u; p.append(im); zone.append(p); await im.decode();
  };
  if (blob.type === 'application/pdf') {
    const pdf = await ouvrirPdf(blob);
    if (pdf.numPages > 60) { const n = pdf.numPages; pdf.destroy(); throw new Error(`Ce document fait ${n} pages. Partage-le ou télécharge-le pour l’imprimer depuis un lecteur PDF.`); }
    for (let n = 1; n <= pdf.numPages; n++) await ajouter(await canvasVersBlob(await pageVersCanvas(await pdf.getPage(n), 1500), 0.92));
    pdf.destroy();
  } else await ajouter(blob);
  /* Nettoyage différé : sur iPhone, print() rend la main avant la fin de l'impression. */
  zone.dataset.lot = urls[0];
  setTimeout(() => { if (zone.dataset.lot === urls[0]) zone.innerHTML = ''; urls.forEach(u => URL.revokeObjectURL(u)); }, 180000);
}

/* Rappel de date à mettre dans le calendrier du téléphone. */
function icsEntretien(a) {
  const j = s => s.replace(/-/g, ''), t = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const lendemain = versDate(a.echeanceDate); lendemain.setDate(lendemain.getDate() + 1);
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Carnet Patrol//FR', 'BEGIN:VEVENT', `UID:${a.e.id}@carnet-patrol`,
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + j(a.echeanceDate), 'DTEND;VALUE=DATE:' + j(isoDate(lendemain)),
    'SUMMARY:' + t(`${nomVehicule(ETAT.vehicule)} : ${a.e.nom}`), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(a.e.nom), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return new Blob([l.join('\r\n')], { type: 'text/calendar' });
}
