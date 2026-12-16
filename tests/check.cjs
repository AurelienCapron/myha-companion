// Exécution locale sans dépendance. Simulation minimale du DOM et du stockage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
class NodeMock{
  constructor(tag){this.tag=tag;this.children=[];this.value='';this.style={};this.textContent=''}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node)}}
  prepend(node){this.children.unshift(node)}
  add(node){this.append(node);if(this.children.length===1)this.value=node.value}
  get childElementCount(){return this.children.length}
  setAttribute(k,v){this[k]=v}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  showModal(){this.open=true}
  close(){this.open=false}
  querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.querySelectorAll(tag)])}
  getContext(){return {fillRect(){}}}
}
function test(userAgent){
  let stored,clip;
  const ids={},nav=new NodeMock('nav');
  const raw=JSON.stringify({version:1,phone:'+33600000000',devices:[{name:'Séjour',actions:[['Test','Éco & été']]}]});
  const env={document:{getElementById:id=>ids[id]??=new NodeMock(id),createElement:t=>new NodeMock(t),
    createElementNS:(_,t)=>new NodeMock(t),querySelector:()=>nav},
    window:{addEventListener(){},scrollTo(){}},location:{hash:'',href:'https://example.org/myha-companion/'},
    localStorage:{getItem:k=>k.endsWith('v1')?raw:stored,setItem:(k,v)=>stored=v},
    navigator:{userAgent,clipboard:{writeText:v=>clip=v}},Option:class extends NodeMock{constructor(t,v){super('option');this.value=v}},
    alert:m=>{if(m!=='Lien copié.')throw Error(m)},confirm:()=>true,structuredClone,TextEncoder,TextDecoder,atob,btoa};
  vm.createContext(env);
  const run=s=>vm.runInContext(s,env);
  for(const name of ['qr.js','notices.js','app.js'])run(fs.readFileSync(name,'utf8'));
  const click=text=>ids.form.querySelectorAll('button').find(b=>b.textContent===text).onclick();
  const inputs=()=>ids.form.querySelectorAll('input');
  const submit=()=>ids.form.onsubmit({preventDefault(){}});
  assert.equal(run('site().devices[0].name'),'Séjour');
  const link=ids.screen.querySelectorAll('a')[0];
  assert.equal(link.href,'sms:+33600000000'+(userAgent==='iPhone'?'&':'?')+'body='+encodeURIComponent('Éco & été'));
  link.onclick({});assert.equal(run('site().history.length'),1);
  run('device()');inputs()[0].value='Volets bureau';inputs()[0].oninput();submit();
  assert.equal(run('site().devices[1].actions[0][1]'),'Ouvre Volets bureau');
  run('device(1,true)');inputs()[0].value='Volets cuisine';inputs()[0].oninput();submit();
  assert.equal(run('site().devices[2].actions[1][1]'),'Ferme Volets cuisine');
  run('move(2,0);device(0)');click('Supprimer de l’application');
  assert.equal(run('site().devices.length'),2);
  run('scene()');inputs()[0].value='Départ';ids.form.querySelectorAll('textarea')[0].value='Je pars';submit();
  run('plan()');inputs()[0].value='Matin';inputs()[1].value='Ouvre les volets';inputs()[1].oninput();submit();
  assert.equal(run('site().plans[0].sms'),'Ouvre les volets tous les jours à 8h');
  run('person()');inputs()[0].value='Lou';inputs()[1].value='0600000001';submit();
  assert.equal(run('site().people.length'),1);
  run('contacts();notifications()');assert.equal(ids.form.querySelectorAll('textarea')[0].value,'Préviens-moi quand on allume Séjour');
  assert.equal(run("schedule('Ouvre volets','Date précise','08:15','2026-12-18')"),'Ouvre volets le 18 décembre à 8h15');
  run('share()');click('Créer le QR Code');click('Copier le lien');
  assert.ok(clip.includes('#myha='));
  env.code=clip.split('#myha=')[1];run('receive(code)');
  assert.equal(run('site().phone'), '');assert.equal(run('site().people.length+site().history.length'),0);
  assert.equal(run('site().devices.length'),2);
  run('configure(true)');inputs()[0].value='Bateau';inputs()[1].value='0600000002';submit();
  assert.equal(run('site().devices.length'),0);
  assert.equal(JSON.parse(stored).sites[0].people.length,1);
  run('offer(JSON.parse(JSON.stringify(state)));assistant();historyView();install();contacts()');
  assert.throws(()=>run('parse({version:1,phone:"?body=1",devices:[]})'));
  for(let i=0;i<4;i++)run('go('+i+')');
  assert.equal(run("schedule('Allume le chauffe-eau','Tous les jours','22:00','','05:00')"),'Allume le chauffe-eau tous les jours entre 22h et 5h');
  assert.equal(run("schedule('Allume la piscine','Chaque vendredi','22:00','','','4h')"),'Allume la piscine tous les vendredis à 22h pendant 4h');
  assert.equal(run("schedule('Allume la piscine','Vendredi','08:00','')"),'Allume la piscine vendredi à 8h');
  for(const m of ['Radio','Mixte']){
    env.model=m;
    run('save(s=>s.model=model);manualGuide();assistant();device()');
    assert.equal(run("sections(site().model).some(row=>row[0]==='Fil pilote')"),m==='Mixte');
    assert.equal(ids.form.querySelectorAll('option').some(o=>o.value.startsWith('Fil pilote')),m==='Mixte');
    assert.equal(JSON.parse(stored).sites.at(-1).model,m);
  }
  run("macroEditor('Nuit','Ferme les volets')");
  assert.equal(ids.form.querySelectorAll('textarea')[0].value,'Nuit=Ferme les volets');
  run("removeRemote('programme')");inputs()[0].value='4';inputs()[0].oninput();
  assert.equal(ids.form.querySelectorAll('textarea')[0].value,'Efface le programme 4');
  console.log(userAgent,'OK');
}
async function worker(){
  const handlers={},scope='https://example.org/myha-companion/';
  let urls;
  const cache={addAll:async paths=>{urls=paths.map(p=>new URL(p,scope).href);paths.forEach(p=>fs.statSync(String(p)))},match:async req=>urls.includes(req.url)?'local':null};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self:{registration:{scope},addEventListener:(k,v)=>handlers[k]=v,clients:{claim(){}}},Request:class{constructor(path){return new String(path)}},caches:{open:async()=>cache,keys:async()=>[]},fetch:()=>{throw Error('offline')}});
  for(const k of ['install','activate'])await new Promise(resolve=>handlers[k]({waitUntil:resolve}));
  for(const url of urls)assert.equal(await new Promise(resolve=>handlers.fetch({request:{url,method:'GET'},respondWith:resolve})),'local');
  console.log(urls.length,'ressources disponibles dans le cache simulé');
}
test('iPhone');test('Android');worker();
