'use strict';
const week=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
function thermostat(){
  openForm('Chauffage');
  const zones=site().zones;
  const zone=select('Zone de chauffe',['1','2','3']);
  const name=field('Équipement associé à la sonde','',50);
  const temp=field('Consigne souhaitée en °C','',6,form,'number');
  temp.step='0.5';temp.min='5';temp.max='30';
  const step=amount=>{temp.value=Math.max(5,Math.min(30,Number(temp.value)+amount));update()};
  form.append(box('tools',btn('− 0,5 °C',()=>step(-.5)),btn('+ 0,5 °C',()=>step(.5))));
  const quick=el('div','','wrap');form.append(quick);
  const duration=field('Durée facultative en minutes','',4,form,'number');duration.min=1;duration.max=1440;
  const sms=preview();
  const index=()=>Number(zone.value)-1;
  function update(){
    const valid=name.value.trim()&&temp.value&&temp.validity.valid&&duration.validity.valid;
    sms.set(valid?'Passe '+name.value.trim()+' à '+temp.value+' degrés'+(duration.value?' pendant '+duration.value+' min':''):'');
  }
  function load(){
    const z=zones[index()];name.value=z?.name||'';temp.value=z?.temp||19;duration.value='';
    quick.replaceChildren(...[...new Set([16,19,21,...(z?.stars||[])])].map(t=>btn(t+' °C',()=>{temp.value=t;update()})));
    update();
  }
  name.oninput=temp.oninput=duration.oninput=update;zone.onchange=load;load();
  form.append(btn('★ Mémoriser la zone et la consigne',()=>{
    if(!sms.value)return alert('Indiquez le nom de la zone et une consigne entre 5 et 30 °C.');
    save(s=>{s.zones[index()]={name:name.value,temp:+temp.value,stars:[...new Set([...(zones[index()]?.stars||[]),+temp.value])].slice(-6)}});
  },'wide'));
  if(site().model==='Mixte'){
    form.append(el('h3','Fil pilote · toute la centrale'),box('tools',...generated('Fil pilote · Mixte / Pro','').map(([label,text])=>btn(label,()=>sms.set(text)))));
  }
  form.append(el('p','Valeurs locales, sans mesure en direct. Vérifiez le couplage de la sonde et la compatibilité des durées avec votre configuration.'),btn('Planning',calendar));
}
function indices(day){
  if(day==='Tous les jours')return [0,1,2,3,4,5,6];
  if(day==='En semaine')return [0,1,2,3,4];
  if(day==='Ce week end')return [5,6];
  const i=week.findIndex(d=>day.toLowerCase().includes(d.toLowerCase()));
  return i<0?[]:[i];
}
function minutes(t){const [h,m]=t.split(':').map(Number);return h*60+m}
function periods(plan){
  const start=minutes(plan.time),length=plan.duration?.match(/^(\d+)\s*(h|min|s)/i);
  const span=plan.end?(minutes(plan.end)-start+1440)%1440||1440:length?Number(length[1])*({h:60,min:1,s:1/60}[length[2].toLowerCase()]):1;
  return indices(plan.day).map(i=>[1440*i+start,1440*i+start+span]);
}
function overlaps(a,b){
  if(a.parity&&b.parity&&a.parity!==b.parity)return false;
  return periods(a).some(([x,y])=>periods(b).some(([u,v])=>[-10080,0,10080].some(k=>x<v+k&&u+k<y)));
}
function calendar(){
  openForm('Planning hebdomadaire');
  form.append(el('p','Modèles locaux par jour de début. Les horaires sans jour de semaine restent dans Automatisations. Les chevauchements indicatifs incluent les autres équipements.'));
  const plans=site().plans;
  week.forEach((day,i)=>{
    const card=el('article');card.append(el('h3',day));
    plans.map((p,j)=>({p,j})).filter(({p})=>indices(p.day).includes(i)).sort((a,b)=>a.p.time.localeCompare(b.p.time)).forEach(({p,j})=>{
      const conflict=plans.some(other=>other!==p&&overlaps(other,p));
      card.append(btn(p.time+(p.end?' → '+p.end:'')+' · '+p.name+(p.parity?' · '+p.parity:'')+(conflict?' · chevauchement':''),()=>plan(j),'wide'));
    });
    form.append(card);
  });
  form.append(btn('+ Programmer plusieurs jours',batch,'primary wide'));
}
function batch(){
  openForm('Semaine personnalisée');
  const pick=picker(),base=field('Commande','',150);base.required=true;
  pick.onchange=()=>base.value=pick.command();
  const checked=week.map(day=>field(' '+day,false,0,form,'checkbox'));
  const parity=select('Semaines',['Toutes','Paires','Impaires']);
  const time=field('Heure de début','08:00',5,form,'time'),end=field('Fin facultative','',5,form,'time');time.required=true;
  const duration=field('Ou durée (ex. 4h)','',8);
  const result=el('div');
  form.oninput=()=>result.replaceChildren();

  submit(()=>{
    const plans=[];
    if(end.value&&duration.value)return alert('Choisissez une durée ou une fin.');
    if(duration.value&&!/^\d+\s*(h|min|s)$/i.test(duration.value))return alert('Exemple de durée valide : 4h');
    checked.forEach((c,i)=>{
      if(!c.checked)return;
      const day='Chaque '+week[i].toLowerCase(),p=parity.value==='Toutes'?'':parity.value;
      const sms=schedule(base.value,day,time.value,'',end.value,duration.value).replace('tous les '+week[i].toLowerCase()+'s',m=>m+(p?' en semaine '+(p==='Paires'?'paire':'impaire'):''));
      plans.push({name:(week[i]+' · '+base.value).slice(0,50),base:base.value,day,parity:p,date:'',time:time.value,end:end.value,duration:duration.value,sms});
    });
    result.replaceChildren();
    if(!plans.length)return alert('Sélectionnez un jour.');
    const total=Math.max(site().plans.length,site().reports.filter(r=>r.kind==='Programme').length)+plans.length;
    result.append(el('p',total+' programmes estimés sur 24. Vérifiez la liste sur Myha avant envoi.'));
    for(const p of plans)result.append(el('p',p.sms+(site().plans.some(o=>overlaps(o,p))?' · chevauchement possible':'')));
    if(total<=24)result.append(btn('Enregistrer les modèles',()=>{if(save(s=>s.plans.push(...plans)))go(2)},'primary wide'));
  },'Vérifier la semaine');
  form.append(result);
}
