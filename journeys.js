'use strict';
// Parcours autonomes. La démonstration n'écrit jamais dans le stockage des centrales.
let demo=false,original=null,undoState=null;
const modes=['Standard','Simplifié','Installateur'];
const profiles={
  'Maison':['Je pars','Je rentre','Bonne nuit','Vacances'],
  'Résidence secondaire':['Préparer mon arrivée','Hivernage'],
  'Camping-car':['Stationnement','Nuit','Départ'],
  'Bateau':['Présence à bord','Absence'],
  'Maintien à domicile':['Surveillance quotidienne','Notifications'],
  'Entreprise':['Ouverture','Fermeture','Week-end'],
  'Collectivité':['Chauffage de salle','Éclairage','Événement']
};
function demoMode(){
  modal.close();undoState=null;
  if(demo){state=original;original=null;demo=false;go(0);return}
  original=state;demo=true;state=initial();
  const s=site();
  s.model='Mixte';s.name='Maison témoin';s.mode='Standard';
  for(const [type,rooms] of Object.entries({'Éclairage':['Salon','Cuisine','Bureau','Entrée'],Volet:['Salon','Bureau','Cuisine'],Portail:['Jardin'],Alarme:['Maison'],Sonde:['Salon','Bureau']})){
    for(const room of rooms){
      const name=type+' '+room;
      s.devices.push({type,name,room,icon:types[type][0],color:type==='Volet'?'Ciel':'Sable',fav:room==='Salon',actions:generated(type,name)});
    }
  }
  s.zones=[{name:'les radiateurs du salon',temp:20,stars:[19]},{name:'les radiateurs du bureau',temp:18,stars:[17]},null];
  s.scenes=['Je pars','Je rentre','Bonne nuit'].map(name=>({name,sms:name}));
  s.plans=['Ouvre les volets','Allume la lumière','Ferme les volets','Éteins la lumière'].map((base,i)=>{
    const time=['08:00','18:00','20:00','23:00'][i],day='Tous les jours';
    return {name:base,base,time,day,date:'',end:'',duration:'',sms:schedule(base,day,time,'')};
  });
  s.reports=[];mergeReport(s,analyze('Myha firmware V.900\nQUALITE DU SIGNAL :\n24/30\nALARME DESACTIVEE\nSONDE N.1\nPOUR L\'EQUIPEMENT\nSalon : 19.5 DEGRES').rows,new Date().toISOString());
  state=parse(state);go(0);
}
function welcome(){
  openForm('Bienvenue sur Myha');
  form.append(el('p','Configurez une installation ou découvrez la maison témoin sans envoyer de SMS.'),
    btn('Configurer ma centrale',()=>configure(false,true),'primary wide'),
    btn('Restaurer une sauvegarde',share,'wide'),btn('Découvrir la démo',demoMode,'wide'),btn('Installer sur mon téléphone',install,'wide'));
}
function verify(){
  openForm('Vérifier la communication');
  form.append(el('p','Ouvrez Messages, envoyez Info et attendez la réponse. Revenez ici pour la coller ou poursuivre après vérification.'),
    smsLink('Demander Info','Info','primary wide'),btn('Coller la réponse',importSMS,'wide'),
    btn('Réponse reçue · ajouter un équipement',newEquipment,'wide'));
}
function newEquipment(){
  openForm('Ajouter un équipement');
  form.append(btn('Déjà configuré sur Myha',()=>device(),'primary wide'),btn('Installer un nouveau module',pairing,'wide'),btn('Importer une liste reçue',importSMS,'wide'));
}
function pairing(){
  openForm('Appairage guidé');
  const kinds=['Prise','Éclairage','Volet','Interrupteur','Détecteur','Sonde'];
  if(site().model==='Mixte')kinds.push('Contacteur filaire','Entrée filaire');
  const type=select('Équipement',kinds);
  const channel=select('Canal de la sonde',['1','2','3']);
  const name=field('Nom ou équipement associé','',50);
  const on=field('Action à l’activation','',120),off=field('Action à la désactivation','',120);
  const list=el('div');form.append(list);
  function show(){
    const t=type.value,emitter=['Interrupteur','Détecteur','Entrée filaire'].includes(t);
    channel.parentElement.hidden=t!=='Sonde';
    on.parentElement.hidden=off.parentElement.hidden=!emitter;
    const cmd=['Ajoute une prise','Ajoute un module de lumière','Ajoute un volet','Ajoute un interrupteur','Ajoute un détecteur','Ajoute la sonde '+channel.value,'Renomme contacteur 1','Reprogramme un interrupteur'][kinds.indexOf(t)];
    list.replaceChildren(el('p','Suivez la notice du module et les réponses de Myha. Vérifiez chaque texte avant envoi. Pour un contacteur, adaptez son ancien nom.'),
      btn('1 · '+cmd,()=>draft('Première commande',cmd),'wide'),
      el('p',emitter?'2 · À la demande de Myha, actionnez l’émetteur.':t==='Sonde'?'2 · Vérifiez le canal et attendez la demande de Myha.':t.includes('filaire')?'2 · Attendez la demande de nom.':'2 · Suivez les indications d’appairage reçues. En cas d’échec, répondez « echec ».'));
    if(!name.value.trim())return;
    list.append(smsLink('3 · Envoyer le nom',name.value.trim(),'wide'));
    if(emitter){
      list.append(el('p','Envoyez chaque action quand Myha la demande. Pour un détecteur sans commande, saisissez « rien ».'));
      if(on.value)list.append(smsLink('Envoyer l’action d’activation',on.value,'wide'));
      if(off.value)list.append(smsLink('Envoyer l’action de désactivation',off.value,'wide'));
    }
    const kind=types[t]?t:'Personnalisé';
    const test=generated(kind,name.value)[0]?.[1]||'Info';
    list.append(smsLink('4 · Tester · '+test,test,'wide'),btn('5 · Test confirmé, créer la fiche',()=>{
      const label=name.value.trim();
      if(site().devices.some(d=>folded(d.name)===folded(label)))return alert('Une fiche porte déjà ce nom.');
      const entry={name:label,type:kind,icon:types[kind][0],color:'Menthe',room:'',fav:false,actions:kind==='Personnalisé'?[['Rapport','Info']]:generated(kind,label)};
      if(save(s=>s.devices.push(entry)))go(0);
    },'primary wide'));
  }
  type.onchange=channel.onchange=name.oninput=on.oninput=off.oninput=show;show();
}
function templates(){
  openForm('Bibliothèque de scénarios');
  const profile=select('Installation',Object.keys(profiles));
  const options=el('div');form.append(options);
  function list(){
    options.replaceChildren(el('p','Choisissez un scénario, puis ajoutez les commandes de vos équipements.'));
    for(const label of profiles[profile.value])options.append(btn(label,()=>scene(-1,label),'wide'));
  }
  profile.onchange=list;list();
}
function easyHome(){
  const s=site();
  screenArea.append(el('h2','Mes commandes'));
  const all=s.devices.flatMap(d=>d.actions.map(([label,text])=>({name:d.name+' · '+label,text,fav:d.fav})));
  const list=all.sort((a,b)=>Number(b.fav)-Number(a.fav)).slice(0,6);
  for(const row of list)screenArea.append(btn(row.name,()=>draft('Confirmer la commande',row.text),'easy wide'));
  if(!list.length)screenArea.append(btn('Ajouter une commande',newEquipment,'wide'));
  screenArea.append(btn('Réglages du mode simplifié',preferences,'plain wide'));
}
function preferences(){
  openForm('Personnalisation');
  const p=site();
  const mode=select('Mode',modes,p.mode);
  const theme=select('Thème',['Automatique','Clair','Sombre'],p.theme);
  const language=select('Navigation',['Français','English'],p.language);
  form.append(el('p','Le mode simplifié affiche jusqu’à six actions, favoris en premier. Les exemples et les assistants techniques restent en français.'));
  const order=[...p.order],panel=el('div');form.append(panel);
  function draw(){
    panel.replaceChildren(el('h3','Ordre des onglets'));
    order.forEach((v,i)=>panel.append(box('row',el('span',labels[0][v]),btn('↑ Monter',()=>{
      if(i){order.splice(i-1,0,order.splice(i,1)[0]);draw()}
    }))));
  }
  draw();
  submit(()=>{if(save(s=>Object.assign(s,{mode:mode.value,theme:theme.value,language:language.value,order})))go(0)});
}
function installer(){
  openForm('Mise en service');
  const s=site();
  const tasks=['Communication vérifiée','Équipements testés','Scénarios vérifiés','Programmations contrôlées','Sauvegarde remise au client'];
  const checks=tasks.map((v,i)=>field(' '+v,s.tasks[i],0,form,'checkbox'));
  const progress=()=>checks.map(c=>c.checked);
  submit(()=>save(x=>x.tasks=progress()),'Enregistrer la progression');
  form.append(btn('Nouvelle installation client',()=>configure(true),'wide'),btn('Partage QR ou JSON',share,'wide'),
    btn('Créer un modèle réutilisable',()=>{
      const template=shareData(false);
      Object.assign(template.sites[0],{name:'Modèle installation',mode:'Installateur',tasks:[]});
      if(confirm('Les noms et SMS libres sont conservés. Vérifiez qu’ils ne contiennent aucune donnée privée.'))download(template,'myha-modele');
    },'wide'),
    btn('Imprimer / Enregistrer en PDF',()=>{
      const sheet=$('sheet');
      sheet.replaceChildren(el('h1','Myha · '+s.name),el('p',s.model+' · '+new Date().toLocaleDateString('fr-FR')),el('h2','Mise en service'));
      tasks.forEach((v,i)=>sheet.append(el('p',(checks[i].checked?'✓ ':'□ ')+v)));
      for(const [title,items] of [['Équipements',s.devices],['Scénarios',s.scenes],['Horaires',s.plans]]){
        sheet.append(el('h2',title));
        items.forEach(item=>sheet.append(el('p',[item.name,item.room,item.day,item.time,item.end].filter(Boolean).join(' · '))));
      }
      modal.close();window.print();
    },'primary wide'));
}
const labels=[['Accueil','Scénarios','Automatisations','Réglages'],['Home','Scenes','Schedules','Settings']];
function extraSettings(){
  const english=site().language==='English';
  screenArea.append(box('grid',btn(english?'Preferences':'Personnalisation',preferences),
    btn('Assistant de mise en route',verify),btn('Installer un module',pairing),
    btn('Mode installateur',installer),btn('Tableau de bord',dashboard),btn('Importer des SMS',importSMS),
    btn(demo?'Quitter la démo':'Découvrir la démo',demoMode),
    btn('Notices hors ligne',()=>{
      openForm('Notices PDF');
      for(const model of ['Radio','Mixte']){
        const a=el('a','Myha '+model,'wide');a.href='docs/'+model.toLowerCase()+'.pdf';a.target='_blank';a.rel='noopener';form.append(a);
      }
    })));
  if(!demo)screenArea.append(btn('Verrouillage local',gateSettings,'wide'));
}
function updateNotice(reg){
  const show=()=>{
    if(!reg.waiting||!navigator.serviceWorker.controller)return;
    $('update').replaceChildren(btn('Mise à jour prête · Recharger',()=>{
      navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
      reg.waiting?.postMessage('activate');
    },'wide primary'));
  };
  show();
  reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',()=>setTimeout(show,200)));
}
// Les libellés de navigation sont traduits sans changer le contenu des SMS.
const en=new Map(Object.entries({
 'Mes équipements':'My devices','Mes scénarios':'My scenes','Automatisations':'Schedules','Réglages':'Settings',
 'Tous':'All','★ Favoris':'★ Favorites','+ Ajouter':'+ Add','+ Créer':'+ Create','Modifier':'Edit','Dupliquer':'Duplicate',
 'Que voulez-vous piloter ?':'What would you like to control ?','Créer ma première fiche':'Add my first device',
 'Commencez par vos volets, votre chauffage ou une commande personnelle.':'Start with shutters, heating or a custom command.',
 'Enregistrer':'Save','Préparer le SMS':'Prepare text message','Copier le texte':'Copy text',
 'Mes commandes':'My controls','Configurer cette centrale':'Configure this hub','+ Ajouter une centrale':'+ Add a hub',
 'Abonnés et alertes':'Users and alerts','Historique des SMS':'Text history','Sauvegarde et partage':'Backup and share',
 'Guide d’installation':'Installation guide','Assistant de mise en route':'Setup wizard','Installer un module':'Pair a device',
 'Mode installateur':'Installer mode','Mise en service':'Commissioning','Tableau de bord':'Dashboard','Importer des SMS':'Import messages',
 'Découvrir la démo':'Try the demo','Quitter la démo':'Exit demo','Notices hors ligne':'Offline manuals','Verrouillage local':'App lock',
 'Personnalisation':'Preferences','Navigation':'Navigation','Thème':'Theme','Ordre des onglets':'Tab order','↑ Monter':'↑ Move up',
 'Ajouter un équipement':'Add a device','Déjà configuré sur Myha':'Already paired','Installer un nouveau module':'Pair a new module',
 'Importer une liste reçue':'Import a list','Nouvel équipement':'New device','Modifier l’équipement':'Edit device',
 'Nom exact dans Myha':'Exact device name','Pièce ou zone':'Room or area','Icône':'Icon','Couleur':'Color',
 ' Ajouter aux favoris':' Add to favorites','Commandes et SMS personnalisés':'Custom commands and messages',
 'Retirer':'Remove','Bouton':'Button','Texte du SMS':'Message text','+ Commande':'+ Command','Régénérer':'Regenerate',
 'Supprimer de l’application':'Delete locally','État de Myha':'Hub status','Rapport de la centrale':'Hub report',
 'Planning':'Weekly view','Plusieurs jours':'Multiple days','Planning hebdomadaire':'Weekly schedule',
 'Bibliothèque par profil':'Scene library','Nom du scénario':'Scene name','Scénario':'Scene',
 'Enregistrer le scénario':'Save scene','Nom':'Name','Commande':'Command','Automatisation':'Schedule',
 'Importer':'Import','Analyser':'Analyze','Importer une réponse':'Import a reply','Dernières informations':'Latest reports',
 'Réponses de Myha':'Messages from Myha','Importer la sélection':'Import selection','Demander Info':'Request Info',
 'Chauffage':'Heating','Zone de chauffe':'Heating zone','Consigne souhaitée en °C':'Target temperature in °C',
 'Ma centrale':'My hub','Modèle de centrale':'Hub model','Nom de l’installation':'Location name','Numéro de la carte SIM Myha':'Myha SIM number',
 'SMS à vérifier et à adapter':'Review and edit your message','Réglages du mode simplifié':'Simple mode settings',
 'Aucun résultat':'No results','Tout afficher':'Show all','Commencer':'Start','Installation':'Location'
}));
function translate(text){return site().language==='English'&&en.has(text)?en.get(text):text}
