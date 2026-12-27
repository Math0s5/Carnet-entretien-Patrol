/* aide.js : guide affiché dans l'application (le PDF du dossier « guides » contient le même texte) */
'use strict';
const AIDE_HTML = `
<h2>1. Mettre l’application en ligne (une seule fois)</h2>
<p>Un iPhone n’installe une application web que depuis une adresse sécurisée (https). GitHub Pages en fournit une gratuitement. Seuls les fichiers du programme y sont déposés : <b>tes factures, photos et données n’y vont jamais</b>.</p>
<ol>
<li>Décompresse le fichier ZIP. Sur iPhone : ouvre-le dans l’app Fichiers, il crée un dossier.</li>
<li>Crée un compte gratuit sur <code>github.com</code>. Choisis bien ton pseudo : il sera dans l’adresse.</li>
<li>Crée un nouveau dépôt (« New repository »), nomme-le <code>carnet-patrol</code>, laisse-le <b>Public</b> et valide.</li>
<li>Sur la page du dépôt, touche « uploading an existing file ». Sélectionne <b>tous les fichiers contenus dans le dossier « application »</b> (les fichiers, pas le dossier), puis valide avec « Commit changes ».</li>
<li>Va dans « Settings », puis « Pages ». Sous « Source », choisis « Deploy from a branch », puis la branche <code>main</code> et <code>/(root)</code>, et touche « Save ».</li>
<li>Attends jusqu’à 10 minutes. Ton adresse est <code>https://ton-pseudo.github.io/carnet-patrol/</code></li>
</ol>
<p class="attention"><b>Garde toujours la même adresse.</b> Les données sont rattachées à elle : si tu en changes, fais d’abord une sauvegarde, puis importe-la à la nouvelle adresse. Ne dépose jamais de sauvegarde sur GitHub, le dépôt est public.</p>

<h2>2. Installer sur iPhone</h2>
<ol>
<li>Ouvre ton adresse dans <b>Safari</b>.</li>
<li>Touche <b>Partager</b> (le carré avec une flèche vers le haut, parfois rangé derrière les trois points).</li>
<li>Touche <b>« Sur l’écran d’accueil »</b>. Si l’option pour l’ouvrir comme app web s’affiche, laisse-la activée. Touche « Ajouter ».</li>
<li>Ouvre le carnet <b>depuis son icône</b> et saisis tes données uniquement là.</li>
</ol>
<p class="attention">Safari et l’application installée ont chacun leur propre mémoire. Une donnée saisie dans Safari n’apparaît pas dans l’application. Supprimer l’icône de l’écran d’accueil peut effacer les données : sauvegarde avant.</p>

<h2>3. Installer sur ordinateur</h2>
<ul>
<li><b>Windows ou Mac, avec Chrome ou Edge :</b> ouvre ton adresse, puis clique sur l’icône d’installation à droite de la barre d’adresse, ou sur « Installer » à l’accueil du carnet.</li>
<li><b>Mac, avec Safari :</b> menu Fichier, puis « Ajouter au Dock ».</li>
</ul>
<p>Après la première ouverture, l’application fonctionne aussi sans Internet.</p>

<h2>4. Utiliser le carnet</h2>
<h3>Pour commencer</h3>
<ol>
<li>À l’accueil, ajoute la photo de ton Patrol et saisis le kilométrage.</li>
<li>Dans <b>Entretiens</b>, touche « Appliquer les valeurs Nissan » et choisis une utilisation normale ou intensive. Ouvre ensuite chaque entretien pour indiquer la dernière fois qu’il a été fait.</li>
<li>Dans <b>Entretiens</b>, active aussi les notifications.</li>
<li>Avec <b>Ajouter</b>, enregistre tes interventions déjà faites, puis les suivantes au fur et à mesure.</li>
</ol>
<h3>Exemple : une vidange à 185 000 km</h3>
<ol>
<li>Touche <b>Ajouter</b>, vérifie la date et saisis 185000.</li>
<li>Touche « Huile », indique la marque, la quantité en litres et le prix du litre. Touche « Filtre », indique la référence et le prix.</li>
<li>Ajoute la photo de la facture et coche « Vidange moteur » et « Filtre à huile » dans les entretiens réalisés.</li>
<li>Enregistre. La prochaine vidange est recalculée. Touche « Compte rendu PDF » pour le partager, l’imprimer ou le conserver.</li>
</ol>
<h3>Le gasoil</h3>
<p>Dans <b>Gasoil</b>, touche « Ajouter un plein ». Remplis deux cases parmi litres, total et prix au litre : la troisième se calcule. Note aussi le kilométrage : il met à jour tes échéances d’entretien. La consommation s’affiche après deux pleins complets.</p>
<h3>Les couleurs</h3>
<ul>
<li><b>Vert :</b> entretien à jour.</li>
<li><b>Orange :</b> il reste moins de 1 000 km ou de 30 jours. Ces seuils se règlent pour chaque entretien.</li>
<li><b>Rouge :</b> échéance dépassée.</li>
<li><b>Gris :</b> il manque une information pour calculer.</li>
</ul>
<h3>Être prévenu</h3>
<ul>
<li><b>Notifications :</b> elles arrivent quand tu notes un plein ou un kilométrage qui approche d’une échéance, ou quand tu ouvres le carnet. Le nombre d’entretiens à prévoir s’affiche sur l’icône si le téléphone le permet. Il faut iOS 16.4 ou plus récent et le carnet installé sur l’écran d’accueil.</li>
<li><b>Calendrier :</b> « Rappels dans mon calendrier » te prévient même carnet fermé, 7 jours avant et le jour même. Pour les échéances en km, la date est estimée d’après ton rythme.</li>
</ul>
<p>Le carnet ne connaît pas ton compteur : c’est ta saisie du kilométrage qui déclenche l’alerte.</p>
<p class="attention">Les intervalles Nissan viennent du manuel d’atelier Patrol GR Y61 de 1998 (réf. SM8E-0Y61E0E, section MA), pour moins de 30 000 km par an. Compare-les à ton carnet d’origine si tu l’as, et rapproche-les si tu roules souvent dans la boue, l’eau ou la poussière.</p>

<h2>5. Sauvegarder et restaurer</h2>
<p>Tout est enregistré sur l’appareil que tu utilises. <b>Le téléphone et l’ordinateur ne se synchronisent pas automatiquement.</b> Un appareil perdu sans sauvegarde, ce sont des données perdues.</p>
<h3>Faire une sauvegarde</h3>
<ol>
<li>Ouvre <b>Sauvegardes</b> (dans « Plus » sur téléphone) et touche « Créer une sauvegarde complète ».</li>
<li>Sur iPhone : « Partager ou enregistrer dans Fichiers », puis choisis iCloud Drive. Sur ordinateur : « Télécharger », puis copie le fichier sur une clé USB ou un espace en ligne.</li>
</ol>
<p>Fais-le après chaque facture importante. L’accueil te le rappelle si des changements attendent et que ta dernière sauvegarde a plus de 30 jours. Garde plusieurs fichiers, pas seulement le dernier.</p>
<h3>Restaurer ou passer d’un appareil à l’autre</h3>
<ol>
<li>Envoie le fichier <code>.patrol</code> sur l’autre appareil : iCloud Drive, AirDrop, e-mail ou clé USB.</li>
<li>Installe et ouvre le carnet, puis va dans <b>Sauvegardes</b>, « Importer une sauvegarde ».</li>
<li>Vérifie le résumé. <b>Fusionner</b> garde la version la plus récente de chaque fiche. <b>Tout remplacer</b> rend l’appareil identique à la sauvegarde.</li>
</ol>
<p>Le plus simple au quotidien : saisis toujours sur le même appareil et importe sur l’autre pour consulter.</p>
<p>Le fichier <code>.patrol</code> est une archive ZIP ordinaire. En remplaçant <code>.patrol</code> par <code>.zip</code>, tu peux l’ouvrir sur n’importe quel ordinateur et retrouver tes factures, tes photos et ton historique dans un tableau, même sans l’application.</p>

<h2>6. Mettre à jour le programme</h2>
<p>Dépose les nouveaux fichiers au même endroit sur GitHub, ils remplacent les anciens. Au lancement suivant, le carnet propose « Mettre à jour ». Tes données ne bougent pas, mais fais une sauvegarde avant, par prudence. Si tu modifies toi-même le code, change aussi le numéro de version en haut de <code>sw.js</code>.</p>
`;
