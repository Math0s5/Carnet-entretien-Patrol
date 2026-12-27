/* ============================================================
   rappels.js : notifications, pastille sur l'icône et calendrier
   Sans serveur, une application web ne peut pas se réveiller seule.
   Les notifications partent donc quand le kilométrage change ou à
   l'ouverture ; le calendrier prend le relais application fermée.
   ============================================================ */
'use strict';

const notifPossibles = () => 'Notification' in self && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);

/* Rythme moyen sur 12 mois, pour estimer la date d'une échéance en km. */
function kmParJour(etat) {
  const p = pointsKm(etat); if (p.length < 2) return null;
  const fin = p[p.length - 1], debut = p.find(x => joursEntre(x.date, fin.date) <= 365);
  const j = joursEntre(debut.date, fin.date), km = fin.km - debut.km;
  return j >= 21 && km > 0 ? km / j : null;
}
/* Première limite atteinte : date fixée, ou date estimée d'après le kilométrage. */
function datePrevue(a) {
  const r = kmParJour(ETAT); let est = null;
  if (a.kmRestant != null && r) {
    const dernier = pointsKm(ETAT).pop().date, d = versDate(dernier); d.setDate(d.getDate() + Math.min(36500, Math.max(0, Math.round(a.kmRestant / r)))); est = isoDate(d);
  }
  if (est && (!a.echeanceDate || est < a.echeanceDate)) return { date: est, estimee: true };
  return a.echeanceDate ? { date: a.echeanceDate, estimee: false } : null;
}

const cleAlerte = a => [a.statut, a.echeanceKm, a.echeanceDate].join('|');
async function verifierAlertes() {
  const l = analyserTout(ETAT).filter(a => a.statut === 'retard' || a.statut === 'bientot');
  if (!notifPossibles() || Notification.permission !== 'granted') return;
  try { if (navigator.setAppBadge) await (l.length ? navigator.setAppBadge(l.length) : navigator.clearAppBadge()); } catch (e) { /* pastille facultative */ }
  const vus = (await BD.lire('kv', s => s.get('alertes')) || {}).vus || {}, neufs = l.filter(a => vus[a.e.id] !== cleAlerte(a));
  if (neufs.length) {
    const un = neufs[0];
    await notifier(neufs.length === 1 ? `${un.e.nom} : ${un.statut === 'retard' ? 'en retard' : 'à prévoir bientôt'}` : `${neufs.length} entretiens à prévoir`,
      neufs.length === 1 ? texteReste(un).replace(/\u00a0/g, ' ') : neufs.slice(0, 5).map(a => `${a.e.nom} (${texteReste(a).replace(/\u00a0/g, ' ')})`).join('\n'));
  }
  await BD.ecrire(['kv'], s => s('kv').put({ cle: 'alertes', vus: Object.fromEntries(l.map(a => [a.e.id, cleAlerte(a)])) }));
}
async function notifier(titre, texte) {
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(titre, { body: texte, icon: 'icone-192.png', badge: 'icone-192.png', tag: 'echeances', data: { url: './#/entretiens' } });
}

const rappelsEnHaut = () => notifPossibles() && Notification.permission === 'default';   // tant que rien n'est activé
function blocRappels() {
  const p = notifPossibles() ? Notification.permission : 'absent';
  const dates = analyserTout(ETAT).some(a => a.statut !== 'fait' && datePrevue(a));
  const etat = p === 'granted' ? `<p>${icone('ok')}<span>Les notifications sont activées. Elles arrivent quand tu notes un plein ou un kilométrage, ou quand tu ouvres le carnet.</span></p>`
    : p === 'denied' ? '<p>Les notifications sont bloquées. Réactive-les dans les réglages du téléphone : Notifications, puis Carnet Patrol.</p>'
    : p === 'absent' ? `<p>${surIOS && !estInstallee() ? 'Ouvre le carnet depuis son icône sur l’écran d’accueil pour activer les notifications.' : 'Cet appareil ne permet pas les notifications ici. Utilise les rappels du calendrier.'}</p>`
    : '<p>Sois prévenu dès qu’une vidange ou un autre entretien approche.</p>';
  return `<section class="rappels"><h2>Rappels sur mon téléphone</h2>${etat}<div class="barre">${p === 'default' ? btn('activer-notifs', 'Activer les notifications', 'principal', 'cloche') : ''}${p === 'granted' ? btn('tester-notif', 'Tester', '', 'cloche') : ''}${dates ? btn('calendrier-tout', 'Rappels dans mon calendrier', '', 'calendrier') : ''}</div>
    <p class="note">Le calendrier te prévient même quand le carnet est fermé. Pour les échéances en km, la date est estimée d’après ton rythme.</p></section>`;
}

/* Fichier calendrier : un évènement par échéance, alertes 7 jours avant et le jour même à 9 h. */
function icsEntretiens(liste) {
  const j = s => s.replace(/-/g, ''), t = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n').replace(/\u00a0/g, ' ');
  /* Une ligne du format iCalendar ne doit pas dépasser 75 octets. */
  const plier = s => { let r = '', n = 0; for (const c of s) { const o = new TextEncoder().encode(c).length; if (n + o > 73) { r += '\r\n '; n = 1; } r += c; n += o; } return r; };
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Carnet Patrol//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'], ts = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  for (const a of liste) {
    const p = datePrevue(a); if (!p) continue;
    const jour = p.date < aujourdhui() ? aujourdhui() : p.date, fin = versDate(jour); fin.setDate(fin.getDate() + 1);
    const alarme = d => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(a.e.nom), 'TRIGGER:' + d, 'END:VALARM'];
    l.push('BEGIN:VEVENT', `UID:${a.e.id}@carnet-patrol`, 'DTSTAMP:' + ts, 'SEQUENCE:' + Math.floor(Date.now() / 60000 - 29000000), 'DTSTART;VALUE=DATE:' + j(jour), 'DTEND;VALUE=DATE:' + j(isoDate(fin)),
      'SUMMARY:' + t(`${nomVehicule(ETAT.vehicule)} : ${a.e.nom}`), 'DESCRIPTION:' + t(`Échéance : ${texteEcheance(a)}${p.estimee ? '\nDate estimée d’après ton rythme. Vérifie le compteur.' : ''}`), 'TRANSP:TRANSPARENT', ...alarme('-P6DT15H'), ...alarme('PT9H'), 'END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return new Blob([l.map(plier).join('\r\n') + '\r\n'], { type: 'text/calendar' });
}
const proposerCalendrier = (liste, nom) => proposerFichier({ titre: 'Rappels de calendrier', blob: icsEntretiens(liste), nom,
  texte: (surIOS ? 'Touche Partager et choisis Calendrier s’il est proposé. Sinon, enregistre le fichier dans Fichiers, puis touche-le pour l’ajouter.' : 'Ouvre le fichier pour l’ajouter à ton calendrier.') + ' Tu seras alerté 7 jours avant et le jour même. Si tu refais l’ajout plus tard, supprime les anciens rappels.' });
