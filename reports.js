'use strict';
// Lecture des blocs émis par interpreteur.cpp V900. Les comptes rendus distants
// sont séparés des commandes locales, notamment pour les horaires partiels.
function analyze(raw){
  const rows=[],unknown=[];
  const add=(kind,name,value='')=>rows.push({kind,name:name.trim(),value:value.trim()});
  const clean=raw.replace(/\r/g,'').split('\n').map(s=>s.trim()).filter(Boolean);
  for(let i=0;i<clean.length;i++){
    const line=clean[i],next=()=>clean[i+1]||'';
    const match=re=>line.match(re);
    let m;
    if(/^LISTE DES .*:|^HISTORIQUE DES COMMANDES|^ETAT DES EQUIPEMENTS/i.test(line))continue;
    if((m=match(/^(RECEPTEUR RADIO|CONTACTEUR FILAIRE|ENTREE RADIO|ENTREE FILAIRE) N[.°]?\s*(\d+)\s*:?(.*)$/i))){
      const label=m[3].trim()||(/^NOM\s*:/i.test(next())?clean[++i]:'');
      if(!label){unknown.push(line);continue}
      const info=[];
      while(/^ACTION (ALLUMAGE|EXTINCTION)/i.test(next()))info.push(clean[++i]);
      add(/^ENTREE/i.test(line)?'Entrée':'Récepteur',label.replace(/^NOM\s*:\s*/i,'').replace(/ \(AVEC RETOUR SMS\)$/i,''),[line,...info].join(' · '));
    }else if((m=match(/^MACRO N[.°]?\s*(\d+)/i))&&next().includes('=')){
      const [name,...parts]=clean[++i].split('=');
      const body=parts.join('=').trim()||(next()&&!isHeader(next())?clean[++i]:'');
      if(body)add('Macro',name,body);else unknown.push(line);
    }else if((m=match(/^PROGRAMME N[.°]?\s*(\d+)/i))){
      const lines=[];
      while(next()&&!isHeader(next()))lines.push(clean[++i]);
      if(lines.length)add('Programme','Programme '+m[1],lines.join(' · '));else unknown.push(line);
    }else if((m=match(/^(?:\(Admin\)\s*)?(.+?)\s*:\s*(\+?\d{8,15})$/i))){
      add('Abonné',m[1],m[2]);
    }else if(/^\d{1,2}-\d\d \d\dh\d\d\s*\(/i.test(line))add('Journal',line);
    else if((m=match(/^Myha firmware V\.?\s*(.+)/i)))add('Info','Firmware',m[1]);
    else if((m=match(/^QUALIT[EÉ] DU SIGNAL\s*:\s*(.*)/i))){
      const signal=m[1]||next();
      if(/^\d+\s*\/\s*30$/.test(signal)){if(!m[1])i++;add('Info','Signal GSM',signal)}else unknown.push(line);
    }else if((m=match(/^(ALARME|SIMULATION DE PRESENCE|MODE SURVEILLANCE)\s+(D[EÉ]S)?ACTIV[EÉ]E\b/i)))add('Info',m[1].toUpperCase(),m[2]?'Désactivée':'Activée');
    else if((m=match(/^FIL PILOTE RADIATEURS EN MODE (.+)/i)))add('Info','Chauffage',m[1]);
    else if((m=match(/^SONDE N[.°]?\s*(\d+)/i))){
      const lines=[];
      while(next()&&!isHeader(next()))lines.push(clean[++i]);
      if(lines.length)add('Info','Sonde '+m[1],lines.join(' · '));else unknown.push(line);
    }else if(/^EQUIPEMENTS EN MARCHE\/OUVERTS/i.test(line)){
      const values=[];
      while(next()&&!isHeader(next()))values.push(clean[++i]);
      if(values.length)add('Info','En marche ou ouverts',values.join(', '));else unknown.push(line);
    }else unknown.push(line);
  }
  return {rows,unknown};
}
function isHeader(s){
  return /^(LISTE DES |HISTORIQUE DES |PROGRAMME N|MACRO N|SONDE N|ENTREE (RADIO|FILAIRE)|RECEPTEUR RADIO N|CONTACTEUR FILAIRE N|QUALIT[EÉ] DU SIGNAL|ALARME |MODE SURVEILLANCE |SIMULATION DE PRESENCE |FIL PILOTE |Myha firmware|EQUIPEMENTS EN MARCHE|\d{1,2}-\d\d \d\dh|\(Admin\)|.+:\s*\+?\d{8,15}$)/i.test(s);
}
function reportDevice(row){
  const name=row.name;
  let type='Personnalisé';
  if(row.kind==='Récepteur'){
    if(/volet/i.test(name))type='Volet';
    else if(/lumi[eè]re|lampe/i.test(name))type='Éclairage';
    else if(/prise/i.test(name))type='Prise';
    else if(/portail/i.test(name))type='Portail';
  }
  return {name,room:'',fav:false,color:'Ciel',icon:types[type][0],type,actions:type==='Personnalisé'?[['Rapport','Info']]:generated(type,name)};
}
const folded=s=>s.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function mergeReport(s,rows,at){
  for(const row of rows){
    const {name,kind,value}=row;
    const same=x=>folded(x.name)===folded(name);
    s.reports=s.reports.filter(x=>x.kind!==kind||!same(x));
    s.reports.unshift({...row,at});
    if(['Récepteur','Entrée'].includes(kind)&&name.length<=50&&!s.devices.some(same))s.devices.push(reportDevice(row));
    if(kind==='Abonné'&&name.length<=24&&!s.people.some(x=>x.phone===value))s.people.push({name,phone:value});
    if(kind==='Macro'&&name.length<=50&&!s.scenes.some(same))s.scenes.push({name,sms:name});
  }
  s.reports=s.reports.slice(0,250);
}
function importSMS(){
  openForm('Importer une réponse');
  form.append(el('p','Collez un ou plusieurs SMS de la centrale « '+site().name+' ». Les informations porteront la date de cet import. Vérifiez la provenance et les commandes proposées.'));
  const area=field('Réponses de Myha','',30000,form,'textarea');area.rows=7;
  const result=el('div');
  area.oninput=()=>result.replaceChildren();
  form.append(btn('Analyser',()=>{
    result.replaceChildren();
    const {rows,unknown}=analyze(area.value);
    const chosen=[];
    result.append(el('p',rows.length+' éléments reconnus. Les fiches existantes restent intactes. Les programmes sont classés en lecture seule. Les informations de même nom sont actualisées.'));
    for(const row of rows){
      const d=['Récepteur','Entrée'].includes(row.kind)?reportDevice(row):null;
      const label=row.kind+' · '+row.name+' '+row.value+(d?' → '+d.actions.map(x=>x[1]).join(' / '):'');
      chosen.push(field(' '+label,true,0,result,'checkbox'));
    }
    if(unknown.length)result.append(el('h3','Non importé'),el('p',unknown.join(' · ')));
    if(rows.length)result.append(btn('Importer la sélection',()=>{
      const selected=rows.filter((_,i)=>chosen[i].checked);
      if(selected.length&&save(s=>mergeReport(s,selected,new Date().toISOString())))dashboard();
    },'primary wide'));
  },'primary'),result);
}
function dashboard(){
  openForm('Dernières informations');
  form.append(el('p','Données issues des SMS collés. La date indique l’import, pas une mesure en direct. Les comptes sont ceux du relevé local cumulé.'),box('tools',btn('Importer',importSMS),btn('Demander Info',()=>draft('Rapport','Info'))));
  const rows=site().reports;
  for(const kind of ['Info','Récepteur','Entrée','Programme','Macro','Abonné','Journal']){
    const items=rows.filter(x=>x.kind===kind);
    if(!items.length)continue;
    const limit=['Programme','Macro'].includes(kind)?24:null;
    form.append(el('h2',kind+' · '+items.length+(limit?' / '+limit:'')));
    for(const r of items){
      const card=el('article');
      card.append(el('h3',r.name),el('p',r.value),el('time',new Date(r.at).toLocaleString('fr-FR')));
      if(kind==='Programme'){
        const model=simplePlan(r);
        if(model)card.append(btn('Vérifier et adapter en modèle local',()=>plan(-1,false,model)));
        else card.append(el('p','Horaire complexe ou incomplet · relevé seul.'));
      }
      form.append(card);
    }
  }
  if(rows.length)form.append(btn('Effacer les relevés',()=>{if(confirm('Effacer les relevés et conserver les fiches ?'))save(s=>s.reports=[])},'danger'));
}
// Ne proposer une conversion automatique que pour un horaire simple et complet.
function simplePlan(row){
  const text=row.value.replace(/ · /g,' ').replace(/\s+/g,' ').trim();
  const m=text.match(/^JE DOIS EXECUTER\s*:\s*(.+?) TOUS LES (JOURS|LUNDIS|MARDIS|MERCREDIS|JEUDIS|VENDREDIS|SAMEDIS|DIMANCHES),? (A|DE) (\d{1,2})H(\d{2})(?: A (\d{1,2})H(\d{2}))?$/i);
  if(!m||m[1].length>150||+m[4]>23||+m[5]>59||+m[6]>23||+m[7]>59||((m[3].toUpperCase()==='DE')!==!!m[6]))return null;
  const day=m[2].toUpperCase()==='JOURS'?'Tous les jours':'Chaque '+m[2].slice(0,-1).toLowerCase();
  const time=m[4].padStart(2,'0')+':'+m[5],end=m[6]?m[6].padStart(2,'0')+':'+m[7]:'';
  return {name:row.name,base:m[1],day,time,end,date:'',duration:'',parity:'',sms:schedule(m[1],day,time,'',end)};
}
