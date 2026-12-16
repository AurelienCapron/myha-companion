'use strict';
// Références aux pages imprimées des deux notices du 22 novembre 2026.
// Chaque ligne contient le titre, les pages Radio et Mixte, le conseil puis les exemples.
const manuals=[
  ['Utilisateurs','8','9','Un numéro étranger requiert son indicatif international. Le carnet de cette application reste local.','Liste des abonnés'],
  ['Modules radio','9–10','10–11','Attendez la réponse de Myha à chaque étape. Après appairage, nommez le module. Précisez « impulsionnel » si nécessaire.','Ajoute une prise','Ajoute un module de lumière','Ajoute un interrupteur'],
  ['Commandes','11','12–14','« Permute » inverse l’état. Le mot « et » sépare plusieurs ordres.','Permute la lumière du salon','Allume le garage','Ouvre le portail','Ferme les volets','Éteins les lumières et active l’alarme'],
  ['Entrées et sorties filaires',null,'13–15','Attendez la réponse de la centrale avant de fournir le nouveau nom. La fiche locale ne renomme pas la sortie.','Renomme contacteur 1','Reprogramme un interrupteur'],
  ['Notifications','11–12','16','Les accusés de réception et les alertes sont deux réglages distincts.','Préviens quand on ouvre le garage','Ne préviens plus quand on ouvre le garage','Stop SMS tous les jours entre 21h et 6h'],
  ['Température','12–14','17–18','Trois canaux de sonde. Pour régler une consigne, indiquez le nom de l’équipement associé à la sonde.','Ajoute la sonde 1','Passe les radiateurs du salon à 18.5 degrés'],
  ['Fil pilote',null,'20–21','Quatre ordres. Avec une sonde associée, utilisez le nom radiateur ou chauffage.','Passe le chauffage en mode confort','Passe le chauffage en mode eco','Passe le chauffage en mode hors gel','Coupe le chauffage','Passe les radiateurs à 15 degrés'],
  ['Programmes horaires','14–15','18–19','Jusqu’à 24 programmes dans la centrale. « Vendredi » est ponctuel, « tous les vendredis » est récurrent.','Liste des programmes','Allume le chauffe-eau vendredi à 18h','Allume le chauffe-eau tous les vendredis à 18h','Allume le chauffe-eau tous les jours entre 22h et 5h','Allume la piscine tous les jours à 22h pendant 4h','Allume les radiateurs des chambres tous les vendredis en semaine paire à 16h pendant 48h'],
  ['Présence et alarme','15–17','21–23','La simulation utilise les équipements dont le nom contient « lumière ». Les alertes concernent le téléphone expéditeur.','Active la simulation','Désactive la simulation','Active la simulation ce week end entre 21h et 7h','Active l’alarme','Désactive l’alarme','Préviens moi en cas d’alerte','Ne me préviens plus en cas d’alerte'],
  ['Aide à domicile','17','24','Dans cet exemple, 4 h est le seuil d’inactivité, de 8 h à 21 h la plage de surveillance. Cette aide complète une présence humaine.','Active la surveillance pendant 4h tous les jours entre 8h et 21h'],
  ['Macros','17–18','24–25','Jusqu’à 24 alias. Redéfinir le même alias remplace son contenu. Après confirmation, envoyez son nom seul.','Liste des macros','Nuit=coupe toutes les lumières et ferme les volets','Open the gate=ouvre le portail'],
  ['État et historique','18, 20','25–26','Info demande un rapport. Historique interroge Myha sur les dix derniers ordres, indépendamment des brouillons locaux.','Info','Historique','Liste des récepteurs','Liste des émetteurs','Liste des téléphones']
];
function sections(model){
  const rows=manuals.filter(row=>row[1]||model==='Mixte');
  if(model==='Radio')rows.push(['Voyant de la centrale','12',null,'Exemple de coupure nocturne.','Éteins la LED tous les jours entre 21h et 8h']);
  return rows;
}
function manualGuide(){
  openForm('Guide SMS · Myha '+site().model);
  const model=site().model;
  form.append(el('p','Notices du 22 novembre 2026 · Touchez un exemple pour adapter le SMS avant envoi.'));
  form.append(el('p',model==='À préciser'?'Commandes communes. Choisissez Radio ou Mixte pour afficher les options du modèle.':
    (model==='Radio'?'24':'19')+' récepteurs et autant d’émetteurs radio au maximum. Ces limites concernent la centrale, pas les fiches locales.'));
  form.append(btn('Choisir le modèle',()=>configure()));
  for(const [title,r,m,help,...examples] of sections(model)){
    const ref=model==='Radio'?'Radio p. '+r:model==='Mixte'?'Mixte p. '+m:'Radio p. '+r+' · Mixte p. '+m;
    const block=el('details');
    block.append(el('summary',title),el('p',ref),el('p',help));
    for(const text of examples)block.append(btn(text,()=>draft(title,text),'wide'));
    form.append(block);
  }
}
function macroEditor(initialName='',initialText=''){
  openForm('Définir une macro');
  form.append(el('p','La centrale accepte 24 macros. Une définition avec le même nom modifie la macro existante. Envoyez ensuite son nom seul pour l’utiliser.'));
  const alias=field('Alias',initialName,50),body=field('Ordres séparés par « et »',initialText,320);
  const sms=preview();
  function update(){
    const a=alias.value.trim(),b=body.value.trim();
    sms.set(a&&b&&!a.includes('=')&&!b.includes('=')&&a!==b?a+'='+b:'');
  }
  alias.oninput=body.oninput=update;update();
}
function removeRemote(kind){
  openForm('Effacer '+(kind==='macro'?'une macro':'un programme'));
  form.append(el('p','Demandez la liste à Myha et vérifiez le numéro retourné. L’ordre supprimera cet élément sur la centrale après envoi. Les fiches locales resteront intactes.'));
  const number=field('Numéro communiqué par Myha (1 à 24)','',2,form,'number');
  number.min=1;number.max=24;
  const sms=preview('',true);
  number.oninput=()=>sms.set(/^([1-9]|1\d|2[0-4])$/.test(number.value)?'Efface '+(kind==='macro'?'la macro ':'le programme ')+number.value:'');
}
