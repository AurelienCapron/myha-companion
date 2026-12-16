'use strict';
// Une configuration locale par navigateur. La V1 reste intacte pour un retour arrière.
const key = 'domethic.myha.v2';
const $ = id => document.getElementById(id);
const form = $('form'), modal = $('modal'), screenArea = $('screen');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const colors = {Menthe:'#cbf3e7',Ciel:'#d1eaff',Sable:'#ffedc8',Rose:'#ffd9df',Lilas:'#e7deff'};
const models=['À préciser','Radio','Mixte'];
const types = {
  'Volet':['🪟','Ouvrir|Ouvre','Fermer|Ferme'],
  'Éclairage':['💡','Allumer|Allume','Éteindre|Éteins'],
  'Prise':['🔌','Allumer|Allume','Éteindre|Éteins'],
  'Portail':['🚪','Ouvrir|Ouvre'],
  'Fil pilote · Mixte / Pro':['🌡️'],
  'Alarme':['🛡️','Activer|Active l’alarme','Désactiver|Désactive l’alarme'],
  'Simulation de présence':['💡','Activer|Active la simulation','Désactiver|Désactive la simulation'],
  'Pompe':['💧','Démarrer|Allume','Arrêter|Éteins'],
  'Sonde':['🌡️','Rapport|Info'],
  'Personnalisé':['🏠']
};
const icons = [...new Set([...Object.values(types).map(t=>t[0]),'🛥️','🚐','🔔','🌿','❤️','☀️','🌙','⭐'])];
const blank = () => ({name:'Ma maison',model:models[0],phone:'',mask:true,devices:[],scenes:[],plans:[],people:[],history:[]});
const initial = () => ({version:2,active:0,sites:[blank()]});
const phoneOK = n => typeof n==='string' && /^\+?\d{8,15}$/.test(n);
const normalize = n => n.replace(/[\s().-]/g,'');
function check(ok){if(!ok) throw Error('Format ou valeur invalide. Vérifiez les champs et la taille de la sauvegarde.')}
function str(s,max=320,optional=false){
  check(typeof s==='string' && (optional || s.trim()) && s.length<=max && !/[\x00-\x1f]/.test(s));
  encodeURIComponent(s);
  return s.trim();
}
function list(items,max,fn){
  check(Array.isArray(items) && items.length<=max);
  return items.map(fn);
}
// Reconstruire uniquement les champs connus avant tout import.
function parse(data){
  if(data.version===1){
    const old=data;
    data=initial();
    Object.assign(data.sites[0],{phone:old.phone,devices:old.devices});
  }
  check(data.version===2 && Number.isInteger(data.active) && data.active>=0 && data.active<data.sites.length);
  const sites=list(data.sites,40,s=>{
    check(typeof s.phone==='string' && (!s.phone || phoneOK(s.phone)));
    return {
      model:models.includes(s.model)?s.model:models[0],mode:modes.includes(s.mode)?s.mode:'Standard',
      theme:['Clair','Sombre'].includes(s.theme)?s.theme:'Automatique',
      language:s.language==='English'?'English':'Français',
      order:Array.isArray(s.order)&&s.order.length===4&&[0,1,2,3].every(n=>s.order.includes(n))?s.order:[0,1,2,3],
      tasks:list(s.tasks??[],5,Boolean),
      zones:list(s.zones??[null,null,null],3,z=>{
        if(!z)return null;
        const degree=t=>{check(Number.isFinite(t)&&t>=5&&t<=30);return t};
        return {name:str(z.name,50),temp:degree(z.temp),stars:list(z.stars,6,degree)};
      }),
      reports:list(s.reports??[],250,r=>({kind:str(r.kind,24),name:str(r.name,320),value:str(r.value,1500,true),at:str(r.at,40)})),
      name:str(s.name,50),phone:s.phone,mask:s.mask!==false,
      devices:list(s.devices,200,d=>{
        check(d.actions.length>0);
        return {name:str(d.name,50),room:str(d.room??'',40,true),fav:!!d.fav,
          type:Object.hasOwn(types,d.type)?d.type:'Personnalisé',
          icon:icons.includes(d.icon)?d.icon:'🏠',color:Object.hasOwn(colors,d.color)?d.color:'Menthe',
          actions:list(d.actions,12,a=>{check(Array.isArray(a));return [str(a[0],25),str(a[1])]})};
      }),
      scenes:list(s.scenes,200,x=>({name:str(x.name,50),sms:str(x.sms)})),
      plans:list(s.plans,200,x=>({name:str(x.name,50),sms:str(x.sms),base:str(x.base),day:str(x.day,30),time:str(x.time,5),date:str(x.date,10,true),end:str(x.end??'',5,true),parity:str(x.parity??'',12,true),duration:str(x.duration??'',8,true)})),
      people:list(s.people,100,x=>{check(phoneOK(x.phone));return {name:str(x.name,24),phone:x.phone}}),
      history:list(s.history,50,x=>({sms:str(x.sms),at:str(x.at,40)}))
    };
  });
  return {version:2,active:data.active,sites};
}
let state=parse(initial()), locked=false, page=0, filter='', query='';
const site=()=>state.sites[state.active];
try{
  const raw=localStorage.getItem(key)??localStorage.getItem('domethic.myha.v1');
  if(raw!==null) state=parse(JSON.parse(raw));
}catch{locked=true;alert('Lecture impossible. Restaurez une sauvegarde dans Réglages.')}
function save(change,refresh=true,undo=false){
  try{
    if(locked && !confirm('Remplacer les données illisibles ?')) return;
    const draft=structuredClone(state);
    change(draft.sites[draft.active],draft);
    const next=parse(draft);
    if(!demo)localStorage.setItem(key,JSON.stringify(next));
    if(refresh)undoState=undo?state:null;
    else if(undoState){undoState=null;$('undo').replaceChildren()}
    state=next;
    locked=false;
    if(refresh){modal.close();render()}
    return true;
  }catch(e){alert('Enregistrement impossible. '+e.message);return false}
}
// Interface sans injection de HTML à partir des données utilisateur.
function el(tag,text='',cls=''){
  const item=document.createElement(tag);
  item.className=cls;
  if(text)item.textContent=['button','label','summary','h2'].includes(tag)?translate(text):text;
  return item;
}
function box(cls,...nodes){const b=el('div','',cls);b.append(...nodes);return b}
function btn(text,fn,cls='',title=''){
  const b=el('button',text,cls);
  b.type='button'; b.onclick=fn;
  if(title){b.title=title;b.setAttribute('aria-label',title)}
  return b;
}
function field(name,value='',max=50,parent=form,type='text'){
  const label=el('label',name);
  const input=el(type==='textarea'?'textarea':'input');
  if(type!=='textarea') input.type=type;
  if(type==='checkbox')input.checked=!!value;
  else{input.value=value;input.maxLength=max}
  label.append(input);parent.append(label);
  return input;
}
function select(name,values,value,parent=form){
  const label=el('label',name), input=el('select');
  for(const v of values) input.add(new Option(v,v));
  if(values.includes(value)) input.value=value;
  label.append(input);parent.append(label);
  return input;
}
function openForm(title){
  $('heading').textContent=translate(title);
  form.replaceChildren();form.oninput=null;
  form.onsubmit=e=>e.preventDefault();
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function submit(fn,text='Enregistrer'){
  const b=el('button',text,'primary');
  b.type='submit';form.append(b);
  form.onsubmit=e=>{e.preventDefault();fn()};
}
function erase(group,i){
  if(i<0)return;
  form.append(btn('Supprimer de l’application',()=>{
    if(confirm('Supprimer localement ? Aucun changement ne sera envoyé à Myha.'))
      save(s=>s[group].splice(i,1),true,true);
  },'danger'));
}
function go(n){page=n;query=filter='';render();window.scrollTo(0,0)}
function masked(s){return s.mask && s.phone ? '•• •• •• '+s.phone.slice(-4):s.phone}
function configure(add=false,wizard=false){
  const item=add?blank():site();
  openForm(add?'Ajouter une centrale':'Ma centrale');
  const name=field('Nom de l’installation',add?'':item.name);
  const model=select('Modèle de centrale',models,item.model);
  const num=field('Numéro de la carte SIM Myha',item.phone,30,form,'tel');
  const mask=field(' Masquer le numéro sur l’accueil',item.mask,0,form,'checkbox');
  name.required=num.required=true;
  submit(()=>{
    const phone=normalize(num.value);
    if(!phoneOK(phone))return alert('Numéro invalide. Saisissez 8 à 15 chiffres avec un + éventuel.');
    filter=query='';
    if(wizard&&model.value===models[0])return alert('Choisissez Radio ou Mixte.');
    const saved=save((s,d)=>{
      if(add){const installerMode=s.mode==='Installateur';s=blank();if(installerMode)s.mode='Installateur';d.active=d.sites.push(s)-1}
      Object.assign(s,{name:name.value,model:model.value,phone,mask:mask.checked});
    });
    if(saved&&wizard)verify();
  });
  if(!add && state.sites.length>1)form.append(btn('Supprimer cette installation',()=>{
    if(confirm('Supprimer cette centrale et toutes ses fiches locales ?'))save((s,d)=>{d.sites.splice(d.active,1);d.active=0},true,true);
  },'danger'));
}
// L’historique trace uniquement l’ouverture demandée, sans présumer de l’envoi.
function smsLink(label,text,cls='',sensitive=false){
  const a=el('a',label,cls);
  const update=()=>{
    a.title=text;
    a.href=!demo&&site().phone?'sms:'+site().phone+(ios?'&body=':'?body=')+encodeURIComponent(text):'#';
  };
  update();
  a.onclick=e=>{
    if(demo){e.preventDefault();alert('Démonstration · Aucun envoi\n'+text);return}
    if(!site().phone){e.preventDefault();if(!modal.open){configure();return}alert('Configurez le numéro de cette centrale avant de préparer le SMS.');return}
    if(!text.trim() || text.length>320 || /[\r\n]/.test(text)){e.preventDefault();alert('Vérifiez le SMS. Une ligne de 1 à 320 caractères.');return}
    if(new TextEncoder().encode(text).length>=280){e.preventDefault();alert('Commande trop longue pour la mémoire du message V900. Raccourcissez le texte.');return}
    if((sensitive||/alarme|supprime|efface|portail|garage|désactive|ajoute le|renomme/i.test(text))&&!confirm('Ouvrir Messages pour « '+site().name+' » ?\n'+text)){e.preventDefault();return}
    if(!sensitive)save(s=>{s.history.unshift({sms:text,at:new Date().toISOString()});s.history.length=Math.min(50,s.history.length)},false);
  };
  a.setSMS=value=>{text=value;update()};
  return a;
}
function preview(initialText='',sensitive=false){
  const sms=field('SMS à vérifier et à adapter',initialText,320,form,'textarea');
  sms.rows=3;
  const count=el('p'),link=smsLink('Préparer le SMS',initialText,'primary',sensitive);
  function refresh(){
    const n=sms.value.length;
    const bytes=new TextEncoder().encode(sms.value).length;
    count.textContent=segments(sms.value)+' · '+n+' caractères · '+bytes+' octets UTF-8 · '+(bytes>=280?'Raccourcissez la commande.':n>155?'Texte long, vérifiez la limite de votre centrale.':'Vérifiez les libellés de votre centrale.');
    link.setSMS(sms.value);
    link.hidden=!sms.value.trim()||n>320||bytes>=280;
  }
  form.append(count,link,btn('Copier le texte',async()=>{
    try{await navigator.clipboard.writeText(sms.value);count.textContent='Texte copié.'}
    catch{sms.select();count.textContent='Sélectionnez Copier.'}
  }));
  sms.oninput=refresh;
  sms.set=value=>{sms.value=value;refresh()};
  refresh();return sms;
}
function draft(title,text,sensitive=false){openForm(title);preview(text,sensitive)}
function generated(type,name){
  if(type.startsWith('Fil pilote'))return [['Confort','Passe le chauffage en mode confort'],['Éco','Passe le chauffage en mode eco'],['Hors gel','Passe le chauffage en mode hors gel'],['Arrêt','Coupe le chauffage']];
  return types[type].slice(1).map(pair=>{
    const [label,pattern]=pair.split('|');
    if(['Alarme','Simulation de présence','Sonde'].includes(type))return [label,pattern];
    return [label,pattern.includes('@')?pattern.replace('@',()=>name):pattern+' '+name];
  });
}
function device(i=-1,duplicate=false){
  const d=site().devices[i];
  if(duplicate)i=-1;
  openForm(i<0?'Nouvel équipement':'Modifier l’équipement');
  const available=Object.keys(types).filter(t=>site().model==='Mixte'||!t.startsWith('Fil pilote')||d?.type===t);
  const type=select('Type',available,d?.type);
  if(site().model!=='Mixte')form.append(el('p','Fil pilote réservé au modèle Mixte. Les fiches existantes sont conservées.'));
  const name=field('Nom exact dans Myha',d?.name);
  name.placeholder='Volets du salon';name.required=true;
  const room=field('Pièce ou zone',d?.room,40);
  const icon=select('Icône',icons,d?.icon??types[type.value][0]);
  const color=select('Couleur',Object.keys(colors),d?.color);
  const fav=field(' Ajouter aux favoris',d?.fav,0,form,'checkbox');
  const advanced=el('details'),fields=el('div');
  const scope=el('p');form.append(scope);
  function showScope(){
    scope.hidden=!['Alarme','Simulation de présence','Sonde','Fil pilote · Mixte / Pro'].includes(type.value);
    scope.textContent='Commande globale de la centrale. Le nom est uniquement celui de la fiche. Pour une sonde, Info demande le rapport général.';
  }
  showScope();
  advanced.append(el('summary','Commandes et SMS personnalisés'),fields);
  form.append(advanced);
  let custom=!!d;
  function action(label='',sms=''){
    if(fields.childElementCount>=12)return alert('12 commandes maximum.');
    const group=el('fieldset');
    field('Bouton',label,25,group).required=true;
    field('Texte du SMS',sms,320,group).required=true;
    group.append(btn('Retirer',()=>{if(fields.childElementCount>1){custom=true;group.remove()}},'danger'));
    fields.append(group);
  }
  function fill(actions){
    fields.replaceChildren();
    if(!actions.length){action();advanced.open=true}
    else for(const pair of actions)action(...pair);
  }
  function regenerate(){custom=false;fill(generated(type.value,name.value.trim()))}
  fields.oninput=()=>custom=true;
  name.oninput=()=>{if(!custom)regenerate();else advanced.open=true};
  type.onchange=()=>{
    showScope();icon.value=types[type.value][0];
    if(!custom||confirm('Remplacer les commandes par le modèle ?'))regenerate();
    advanced.open=true;
  };
  advanced.append(btn('+ Commande',()=>{custom=true;action()}),btn('Régénérer',()=>{if(confirm('Remplacer les textes par le modèle ?'))regenerate()}));
  if(d){
    fill(d.actions);advanced.open=true;
    custom=JSON.stringify(d.actions)!==JSON.stringify(generated(d.type,d.name));
  }else regenerate();
  form.append(el('p','Les textes personnalisés et les scénarios déjà enregistrés restent indépendants du nom. Vérifiez-les après un changement.'));
  submit(()=>{
    const actions=Array.from(fields.children,g=>Array.from(g.querySelectorAll('input'),x=>x.value.trim()));
    if(site().devices.some((x,j)=>j!==i&&folded(x.name)===folded(name.value)))return alert('Équipement déjà présent. Choisissez un nom distinct.');
    filter=query='';
    save(s=>{s.devices[i<0?s.devices.length:i]={name:name.value,room:room.value,type:type.value,icon:icon.value,color:color.value,fav:fav.checked,actions}});
  });
  erase('devices',i);
}
function move(from,to){
  if(to<0||to>=site().devices.length||from===to)return;
  save(s=>s.devices.splice(to,0,s.devices.splice(from,1)[0]));
}
function menu(i){
  openForm(site().devices[i].name);
  form.append(box('tools',btn('Modifier',()=>device(i)),btn('Dupliquer',()=>device(i,true)),
    btn('↑ Monter',()=>move(i,i-1)),btn('↓ Descendre',()=>move(i,i+1))));
  erase('devices',i);
}
function home(){
  const devices=site().devices;
  const filters=el('div','','filters'),grid=el('div','','grid');
  const search=el('input');search.type='search';search.placeholder=site().language==='English'?'Search devices':'Rechercher un équipement';search.value=query;
  search.setAttribute('aria-label',search.placeholder);
  const rooms=[...new Set(devices.map(x=>x.room).filter(Boolean))];
  if(filter && filter!=='*' && !rooms.includes(filter))filter='';
  screenArea.append(box('row',el('h2','Mes équipements'),btn('+ Ajouter',newEquipment,'primary')));
  if(devices.length)screenArea.append(search,filters);
  screenArea.append(grid);
  function draw(){
    filters.replaceChildren();grid.replaceChildren();
    for(const f of ['','*',...rooms])filters.append(btn(f==='*'?'★ Favoris':f||'Tous',()=>{filter=f;draw()},filter===f?'selected':''));
    devices.forEach((d,i)=>{
      if(filter==='*'?!d.fav:filter && d.room!==filter)return;
      if(!(d.name+' '+d.room).toLowerCase().includes(query.toLowerCase()))return;
      const card=el('article'),badge=el('span',d.icon,'badge');
      badge.style.background=colors[d.color];
      card.draggable=true;
      card.ondragstart=e=>e.dataTransfer.setData('application/x-myha',String(i));
      card.ondragover=e=>e.preventDefault();
      card.ondrop=e=>{
        e.preventDefault();
        const from=e.dataTransfer.getData('application/x-myha');
        if(/^\d+$/.test(from))move(Number(from),i);
      };
      card.append(box('row',badge,box('',el('h3',d.name),el('p',d.room||d.type)),
        btn(d.fav?'★':'☆',()=>save(s=>s.devices[i].fav=!d.fav),'plain','Favori · '+d.name),
        btn('•••',()=>menu(i),'plain','Options · '+d.name)),
        box('tools',...d.actions.map(([label,text])=>smsLink(label,text))));
      grid.append(card);
    });
    if(!grid.childElementCount)grid.append(box('empty',el('h3',devices.length?'Aucun résultat':'Que voulez-vous piloter ?'),
      el('p',devices.length?'Changez de filtre ou de recherche.':'Commencez par vos volets, votre chauffage ou une commande personnelle.'),
      devices.length?btn('Tout afficher',()=>go(0)):btn('Créer ma première fiche',newEquipment)));
  }
  search.oninput=()=>{query=search.value;draw()};draw();
}
// Les modèles composent du texte. Myha reste responsable de la programmation.
const scenarios=['Je pars','Je rentre','Bonne nuit','Bonjour','Vacances','Hors gel','Noël','Soirée cinéma'];
const days=['Tous les jours','Aujourd’hui','Demain','Chaque lundi','Chaque mardi','Chaque mercredi','Chaque jeudi','Chaque vendredi','Chaque samedi','Chaque dimanche','En semaine','Ce week end','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche','Date précise'];
function picker(){
  const commands=site().devices.flatMap(d=>d.actions.map(([label,sms])=>[d.name+' · '+label,sms]));
  const input=select('Commande de départ',['Saisie libre',...commands.map(c=>c[0])]);
  input.command=()=>commands[input.selectedIndex-1]?.[1]||'';
  return input;
}
function assistant(){
  openForm('Assistant SMS');
  const pick=picker();
  const catalog=['Commande libre',...sections(site().model).flatMap(row=>row.slice(4))];
  const model=select('Exemples Myha à adapter',catalog);
  const base=field('Action ou commande libre','',320);
  model.onchange=()=>{base.value=model.selectedIndex?model.value:'';update()};
  base.placeholder='Allume la lumière';
  const duration=field('Durée facultative','',4,form,'number');
  duration.min=1;duration.max=1440;
  const unit=select('Unité',['minutes','secondes','heures']);
  const sms=preview();
  function update(){sms.set(base.value+(duration.value?' pendant '+duration.value+' '+unit.value:''))}
  pick.onchange=()=>{base.value=pick.command();update()};
  base.oninput=duration.oninput=unit.onchange=update;
}
function scene(i=-1,suggested=''){
  const item=site().scenes[i];
  openForm('Scénario');
  const name=field('Nom du scénario',item?.name||suggested);name.required=true;
  const preset=select('Raccourci déjà programmé',['Personnalisé',...scenarios]);
  const pick=picker();
  const add=btn('Ajouter cette action',()=>{
    if(!pick.command())return alert('Sélectionnez une commande de votre installation.');
    sms.set([sms.value.trim(),pick.command()].filter(Boolean).join(' et '));
  });
  form.append(add,el('p','Utilisez un raccourci connu de Myha ou assemblez plusieurs actions. Enregistrer crée uniquement une fiche locale.'));
  const sms=preview(item?.sms);
  preset.onchange=()=>{if(preset.selectedIndex){name.value=preset.value;sms.set(preset.value)}};
  submit(()=>save(s=>s.scenes[i<0?s.scenes.length:i]={name:name.value,sms:sms.value}),'Enregistrer le scénario');
  form.append(btn('Définir comme macro sur Myha',()=>macroEditor(name.value,sms.value),'wide'));
  erase('scenes',i);
}
function schedule(base,day,time,date,end='',duration=''){
  if(!base.trim()||!time)return '';
  const [h,m]=time.split(':');
  const months=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const [,month,number]=date.split('-');
  const when=day.startsWith('Chaque ')?'tous les '+day.slice(7)+'s':day==='Date précise'?(date?'le '+Number(number)+' '+months[Number(month)-1]:''):day.toLowerCase();
  const start=Number(h)+'h'+(m==='00'?'':m);
  const stop=end?Number(end.slice(0,2))+'h'+(end.slice(3)==='00'?'':end.slice(3)):'';
  const range=stop?' entre '+start+' et '+stop:' à '+start+(duration?' pendant '+duration:'');
  return when?base.trim()+' '+when+range:'';
}
function plan(i=-1,copy=false,source=null){
  const item=source||site().plans[i];
  if(copy)i=-1;
  openForm('Automatisation');
  const name=field('Nom',item?.name);name.required=true;
  const pick=picker(),base=field('Commande',item?.base,320);base.required=true;
  base.placeholder='Ouvre les volets du salon';
  const day=select('Répétition ou échéance',days,item?.day);
  const parity=select('Parité pour un jour récurrent',['Toutes','Paires','Impaires'],item?.parity);
  const date=field('Date · jour et mois uniquement',item?.date,10,form,'date');
  const time=field('Heure locale de Myha',item?.time||'08:00',5,form,'time');time.required=true;
  const end=field('Fin facultative · plage horaire',item?.end,5,form,'time');
  const duration=field('Ou durée · par exemple 4h ou 10 min',item?.duration,8);
  form.append(el('p','24 programmes sur Myha. Vendredi seul est ponctuel, Chaque vendredi est récurrent.'));
  form.append(el('p','Enregistrer garde le modèle ici. Envoyez le SMS pour programmer Myha et vérifiez sa réponse. Modifier ou supprimer la fiche ne retire aucun horaire de la centrale.'));
  const sms=preview(item?.sms);
  function update(){
    date.parentElement.hidden=day.value!=='Date précise';
    date.required=!date.parentElement.hidden;
    if(end.value)duration.value='';
    duration.disabled=!!end.value;
    parity.parentElement.hidden=!day.value.startsWith('Chaque ');
    let text=schedule(base.value,day.value,time.value,date.value,end.value,duration.value.trim());
    if(!parity.parentElement.hidden&&parity.value!=='Toutes')text=text.replace('tous les '+day.value.slice(7)+'s',m=>m+' en semaine '+(parity.value==='Paires'?'paire':'impaire'));
    sms.set(text);
  }
  pick.onchange=()=>{base.value=pick.command();update()};
  base.oninput=parity.onchange=day.onchange=date.oninput=time.oninput=end.oninput=duration.oninput=update;
  update();if(item)sms.set(item.sms);
  submit(()=>{
    if(i<0&&Math.max(site().reports.filter(r=>r.kind==='Programme').length,site().plans.length)>=24)return alert('24 modèles présents. Vérifiez la liste des programmes sur Myha.');
    const entry={parity:parity.parentElement.hidden||parity.value==='Toutes'?'':parity.value,name:name.value,base:base.value,day:day.value,time:time.value,date:date.value,end:end.value,duration:duration.value.trim(),sms:sms.value};
    if(site().plans.some((p,j)=>j!==i&&overlaps(p,entry))&&!confirm('Chevauchement possible avec un autre horaire local. Continuer ?'))return;
    save(s=>s.plans[i<0?s.plans.length:i]=entry);
  },'Enregistrer le modèle');
  if(i>=0)form.append(btn('Dupliquer',()=>plan(i,true)));
  erase('plans',i);
}
function collection(planning){
  const items=planning?site().plans:site().scenes, edit=planning?plan:scene;
  screenArea.append(box('row',el('h2',planning?'Automatisations':'Mes scénarios'),btn('+ Créer',()=>edit(),'primary')));
  screenArea.append(planning?box('tools',btn('Planning',calendar),btn('Plusieurs jours',batch)):btn('Bibliothèque par profil',templates,'wide'));
  if(planning&&!demo)screenArea.append(el('p','Modèles enregistrés sur cet appareil. En navigation privée, exportez-les avant de fermer la session.'),btn('Sauvegarder mes modèles et autres réglages',share,'wide'));
  if(planning)screenArea.append(el('p','Consultez les programmes de Myha avant de renvoyer un ordre.'),
    btn('Demander les programmes',()=>draft('Programmes','Liste des programmes')));
  if(planning)screenArea.append(btn('Effacer un programme sur Myha',()=>removeRemote('programme'),'plain'));
  else screenArea.append(box('wrap',btn('Lister les macros',()=>draft('Macros','Liste des macros')),btn('Définir une macro',()=>macroEditor()),btn('Effacer une macro',()=>removeRemote('macro'),'plain')));
  const grid=el('div','','grid');
  if(!items.length)grid.append(box('empty',el('h3',planning?'À quelle heure ?':'Plusieurs actions en un geste'),
    el('p',planning?'Programmez par exemple l’ouverture des volets à 8 h.':'Choisissez un raccourci existant ou composez un SMS.'),
    btn('Commencer',()=>edit())));
  items.forEach((item,i)=>{
    const card=el('article');
    card.append(box('row',el('h3',item.name),btn('Modifier',()=>edit(i),'plain')),el('p',item.sms),
      smsLink(planning?'Programmer par SMS':'Préparer le SMS',item.sms,'wide'));
    grid.append(card);
  });
  screenArea.append(grid);
}
function person(i=-1){
  openForm('Contact de confiance');
  const x=site().people[i];
  const name=field('Prénom ou nom court',x?.name,24);
  const phone=field('Téléphone',x?.phone,30,form,'tel');
  const role=select('Rôle pour le SMS d’ajout',['Invité','Voisin vigilant']);
  form.append(el('p','Le voisin vigilant reçoit les alertes sans droit de commande. Le rôle choisi sert uniquement à préparer le SMS.'));
  form.append(el('p','Le carnet reste local. Une modification du carnet ne change pas les autorisations dans Myha.'));
  function entry(){
    const n=normalize(phone.value),label=name.value.trim();
    if(!phoneOK(n)||!/^([+]|0)/.test(n)||!label||new TextEncoder().encode(label).length>27||/[,;\d]/.test(label)){
      alert('Indiquez un prénom court et un numéro commençant par 0 ou +.');return;
    }
    return {name:label,phone:n};
  }
  submit(()=>{const v=entry();if(v && save(s=>s.people[i<0?s.people.length:i]=v))contacts()},'Enregistrer dans le carnet');
  form.append(box('tools',btn('Ajouter sur Myha',()=>{
    const v=entry();if(v)draft('Ajouter un abonné','Ajoute le '+v.phone+(role.value==='Voisin vigilant'?' pour le voisin ':' pour ')+v.name,true);
  }),btn('Retirer de Myha',()=>{
    const v=entry();if(v)draft('Retirer un abonné','Supprime le '+v.phone,true);
  },'danger')));
  erase('people',i);
}
function notifications(){
  openForm('Notifications par équipement');
  const devices=site().devices;
  if(!devices.length){form.append(el('p','Créez une fiche depuis l’accueil pour choisir un équipement.'));return}
  const choice=select('Équipement',devices.map(d=>d.name));
  const event=select('Événement',['allume','éteint','ouvre','ferme']);
  const mode=select('Sur mon téléphone',['Recevoir les notifications','Arrêter les notifications']);
  const sms=preview('',true);
  function update(){
    const prefix=mode.selectedIndex?'Ne me préviens plus':'Préviens-moi';
    sms.set(prefix+' quand on '+event.value+' '+choice.value);
  }
  choice.onchange=event.onchange=mode.onchange=update;
  update();
}
function contacts(){
  openForm('Abonnés et alertes');
  form.append(btn('Demander la liste des abonnés',()=>draft('Abonnés','Liste des abonnés',true)),
    el('h3','Mes alertes'),el('p','Ces commandes concernent uniquement le téléphone expéditeur.'),
    box('tools',btn('Activer',()=>draft('Mes alertes','Préviens moi en cas d’alerte',true)),
      btn('Désactiver',()=>draft('Mes alertes','Ne me préviens plus en cas d’alerte',true))),
    btn('Notifications par équipement',notifications,'wide'),el('h2','Carnet local'),btn('+ Contact',()=>person()));
  site().people.forEach((x,i)=>form.append(btn(x.name+' · '+masked({...x,mask:site().mask}),()=>person(i),'wide')));
}
function historyView(){
  openForm('SMS préparés');
  form.append(el('p','50 derniers brouillons locaux hors gestion des abonnés. Aucun suivi de l’envoi ou de la réponse.'));
  form.append(btn('Demander les 10 derniers ordres à Myha',()=>draft('Historique de la centrale','Historique',true)));
  if(site().history.length)form.append(btn('Effacer l’historique',()=>{if(confirm('Effacer les brouillons ?'))save(s=>s.history=[])},'danger'));
  for(const x of site().history)form.append(el('p',new Date(x.at).toLocaleString('fr-FR')),btn(x.sms,()=>draft('Réutiliser',x.sms),'wide'));
}
function install(){
  openForm('Installer Myha');
  form.append(el('p','Attendez « Hors ligne disponible ». Ouvrez ensuite l’application une première fois depuis son icône avec Internet.'),
    el('h3','iPhone · Safari'),el('p','Partager → Sur l’écran d’accueil → Ajouter.'),
    el('h3','Android · Chrome'),el('p','Menu ⋮ → Ajouter à l’écran d’accueil → Installer.'),
    el('p','Le réseau mobile reste nécessaire pour envoyer un SMS. Si le texte manque, copiez-le depuis l’assistant. Exportez régulièrement vos données, notamment avant une réinstallation.'));
}
// Le fragment reste dans le navigateur. Les partages ajoutent une centrale après validation.
function offer(data,append=false){
  const incoming=parse(data);
  if(append){
    check(incoming.sites.length===1);
    const s=incoming.sites[0];
    if(confirm('Ajouter « '+s.name+' » avec '+s.devices.length+' équipement(s) ? Vérifiez le numéro et les commandes avant utilisation.')){
      query=filter='';
      save((_,d)=>d.active=d.sites.push(s)-1);
    }
  }else if(confirm('Remplacer toutes les installations locales par les '+incoming.sites.length+' installation(s) du fichier ?')){
    query=filter='';save((_,d)=>Object.assign(d,incoming));
  }
}
function download(data,name){
  const a=el('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function shareData(include){
  const s={...site(),history:[],people:[],reports:[],tasks:[],mode:'Standard'};
  if(!include)s.phone='';
  return {version:2,active:0,sites:[s],shared:true};
}
function share(){
  openForm('Sauvegarde et partage');
  form.append(el('p','La sauvegarde complète inclut les numéros, les brouillons et les commandes en clair. Conservez-la en lieu sûr.'),
    btn('Exporter toutes les centrales',()=>download(state,'myha-sauvegarde'),'primary wide'));
  form.append(btn('Exporter avec mot de passe',()=>backupPassword(),'wide'));
  const input=field('Importer un fichier JSON','',50,form,'file');input.accept='.json,application/json';
  input.onchange=async()=>{
    const file=input.files[0];input.value='';if(!file)return;
    try{check(file.size<=24000000);const data=JSON.parse(await file.text());if(data.encrypted)return backupPassword(data);offer(data,data.shared===true)}
    catch{alert('Fichier invalide ou trop volumineux.')}
  };
  form.append(el('h2','Partager cette centrale'),el('p','Carnet et historique exclus. Vérifiez les textes libres, qui peuvent contenir des données privées. Le QR contient un lien en clair. Scannez-le avec l’appareil photo ou collez-le dans Myha.'));
  const include=field(' Inclure le numéro de la centrale',false,0,form,'checkbox');
  const result=el('div');
  include.onchange=()=>result.replaceChildren();
  form.append(box('tools',btn('Fichier partagé',()=>download(shareData(include.checked),'myha-partage')),
    btn('Créer le QR Code',()=>{
      result.replaceChildren();
      try{
        const bytes=new TextEncoder().encode(JSON.stringify(shareData(include.checked)));
        check(bytes.length<1200);
        const url=location.href.split(/[?#]/)[0]+'#myha='+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
        check(url.length<=1600);
        const qr=new QRCode(0,0);qr.addData(url);qr.make();
        const canvas=el('canvas'),ctx=canvas.getContext('2d'),n=qr.getModuleCount();
        canvas.width=canvas.height=(n+8)*6;
        ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black';
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*6,(y+4)*6,6,6);
        result.append(canvas,btn('Copier le lien',async()=>{try{await navigator.clipboard.writeText(url);alert('Lien copié.')}catch{prompt('Copiez ce lien',url)}}));
        modal.scrollTop=modal.scrollHeight;
      }catch{result.append(el('p','QR indisponible ou trop volumineux. Utilisez le fichier partagé.'))}
    })),result);
  const pasted=field('Ou coller un lien Myha','',2000);
  form.append(btn('Importer le lien',()=>receive(pasted.value.split('#myha=')[1])));
}
function receive(code){
  try{
    check(code && code.length<=1800);
    const raw=atob(code.replaceAll('-','+').replaceAll('_','/'));
    const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
    check(data.shared===true);offer(data,true);
  }catch{alert('Lien de partage invalide.')}
}
function readHash(){
  if(!location.hash.startsWith('#myha='))return;
  const code=location.hash.slice(6);
  history.replaceState(null,'',location.pathname+location.search);
  receive(code);
}
function settings(){
  screenArea.append(el('h2','Réglages'),box('grid',
    btn('Configurer cette centrale',()=>configure()),btn('+ Ajouter une centrale',()=>configure(true)),
    btn('Abonnés et alertes',contacts),btn('Historique des SMS',historyView),
    btn('Sauvegarde et partage',share),btn('Guide d’installation',install)),
    el('p','Myha Companion · 4.0.1 · Données locales uniquement'));
}
const paths=[
  'M3 11 12 3 21 11V21H15V14H9V21H3Z',
  'M5 3 21 12 5 21Z',
  'M12 3A9 9 0 1 1 11.99 3M12 7V12L16 14',
  'M3 7H8M12 7H21M3 17H13M17 17H21M8 4V10H12V4ZM13 14V20H17V14Z'
];
function symbol(i){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({width:22,height:22,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.9,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true}))svg.setAttribute(k,v);
  path.setAttribute('d',paths[i]);svg.append(path);return svg;
}
function render(){
  const sites=$('sites');
  sites.replaceChildren(...state.sites.map((s,i)=>new Option(s.name,String(i))));
  sites.value=String(state.active);
  $('number').textContent=masked(site())||'Configurer le numéro →';
  $('guideBar').replaceChildren(box('row',btn('Guide SMS · '+site().model,manualGuide,'plain'),btn('État de Myha',()=>draft('Rapport de la centrale','Info'))));
  screenArea.replaceChildren();
  const easy=site().mode==='Simplifié',english=site().language==='English';
  $('install').textContent=english?'Install':'Installer';
  $('helper').textContent=english?'SMS assistant':'Assistant SMS';
  $('caption').textContent=english?'MY HUB':'MA CENTRALE';
  $('note').textContent=english?'Review the recipient and text in Messages. Check the reply from Myha for confirmation.':'Vérifiez le destinataire et le texte dans Messages. Seule la réponse de Myha confirme une action.';
  document.body.dataset.theme=site().theme;
  document.body.classList.toggle('simple',easy);
  $('demo').replaceChildren();
  if(demo)$('demo').append(btn('DÉMONSTRATION · Aucun envoi · Quitter',demoMode,'wide'));
  $('undo').replaceChildren();
  if(undoState)$('undo').append(btn('Annuler la suppression',()=>save((s,d)=>Object.assign(d,undoState)),'wide'));
  $('extras').replaceChildren();
  if(!easy&&page===0){
    const summary=site().reports.filter(r=>r.kind==='Info').slice(0,4);
    if(summary.length){
      const panel=el('div','','summary');
      for(const row of summary){
        const card=el('article');
        card.append(el('small',row.name),el('h3',row.value),el('time','Import · '+new Date(row.at).toLocaleString('fr-FR')));
        panel.append(card);
      }
      $('extras').append(panel);
    }
    $('extras').append(box('tools',btn(english?'Dashboard':'Tableau de bord',dashboard),btn(english?'Import SMS':'Importer un SMS',importSMS),btn(english?'Heating':'Chauffage',thermostat),btn(english?'Weekly plan':'Planning',calendar)));
    if(site().mode==='Installateur')$('extras').append(btn('Mise en service',installer,'primary wide'));
  }
  if(easy)easyHome();
  else{
    [home,()=>collection(false),()=>collection(true),settings][page]();
    if(page===3)extraSettings();
  }
  document.querySelector('nav').replaceChildren(...site().order.map(i=>{
    const name=labels[english?1:0][i];
    const b=btn(name,()=>go(i));b.prepend(symbol(i));if(page===i)b.setAttribute('aria-current','page');return b;
  }));
}
$('editSite').append(symbol(3));
$('editSite').onclick=()=>configure();
$('number').onclick=()=>configure();
$('sites').onchange=e=>{query=filter='';save((_,d)=>d.active=Number(e.target.value))};
$('close').onclick=()=>modal.close();
$('helper').onclick=assistant;
$('install').onclick=install;
$('install').hidden=!!navigator.standalone;
function launch(){
  window.addEventListener('hashchange',readHash);
  render();
  if(location.hash.startsWith('#myha=')){readHash();return}
  const action=new URLSearchParams(location.search).get('open');
  if(action)history.replaceState(null,'',location.pathname);
  if(action==='demo')demoMode();
  else if(action==='heat')thermostat();
  else if(action==='week')calendar();
  else if(action==='sms')importSMS();
  else if(!locked&&!site().phone&&!site().devices.length)welcome();
}
startProtected(launch);
async function prepareOffline() {
  try {
    const reg=await navigator.serviceWorker.register('./sw.js');
    updateNotice(reg);
    await navigator.serviceWorker.ready;
    $('offline').textContent = '✓ Hors ligne disponible';
  } catch { $('offline').textContent = 'Mode hors ligne indisponible'; }
}
prepareOffline();
