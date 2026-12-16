// Exécution locale sans dépendance. Simulation minimale du DOM et du stockage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
class NodeMock{
  constructor(tag){this.tag=tag;this.children=[];this.value='';this.validity={valid:true};this.dataset={};this.classList={toggle(){},add(){},remove(){}};this.style={};this.textContent=''}
  addEventListener(){}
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
async function test(userAgent){
  let stored,clip;
  const ids={},nav=new NodeMock('nav');
  const raw=JSON.stringify({version:1,phone:'+33600000000',devices:[{name:'Séjour',actions:[['Test','Éco & été']]}]});
  const env={URLSearchParams,crypto:require('node:crypto').webcrypto,document:{body:new NodeMock('body'),getElementById:id=>ids[id]??=new NodeMock(id),createElement:t=>new NodeMock(t),
    createElementNS:(_,t)=>new NodeMock(t),querySelector:()=>nav},
    window:{addEventListener(){},scrollTo(){}},location:{hash:'',href:'https://example.org/myha-companion/'},
    localStorage:{getItem:k=>k.endsWith('v1')?raw:stored,setItem:(k,v)=>stored=v},
    navigator:{userAgent,clipboard:{writeText:v=>clip=v}},Option:class extends NodeMock{constructor(t,v){super('option');this.value=v}},
    alert:m=>{if(m!=='Lien copié.')throw Error(m)},confirm:()=>true,structuredClone,TextEncoder,TextDecoder,atob,btoa};
  vm.createContext(env);
  const run=s=>vm.runInContext(s,env);
  for(const name of ['qr.js','notices.js','privacy.js','reports.js','comfort.js','journeys.js','app.js'])run(fs.readFileSync(name,'utf8'));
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
  const previous=stored;
  run('demoMode()');
  assert.equal(run('site().devices.length'),11);
  assert.equal(run('site().plans.length'),4);
  assert.equal(run("smsLink('Test','Info').href"),'#');
  run('save(s=>s.name="Test");dashboard();thermostat();calendar();batch();templates();pairing();installer();preferences();welcome();demoMode()');
  assert.equal(stored,previous);
  env.sample='LISTE DES EQUIPEMENTS :\nRECEPTEUR RADIO N.1\nNOM : lumière bureau (AVEC RETOUR SMS)\nENTREE FILAIRE N.3\nNOM : interrupteur\nACTION ALLUMAGE : rien\nACTION EXTINCTION : rien\nMACRO N.3\nnuit=\néteins les lumières\nPROGRAMME N.5 (Lou)\nJE DOIS EXECUTER :\nouvre les volets\nTOUS LES JOURS\nA 8H00\n(Admin) Anne : +33600000001\n16-12 08h12 (Anne) test\nQUALITE DU SIGNAL :\n27/30\nALARME DESACTIVEE\nSONDE N.2\nPOUR L\'EQUIPEMENT\nCuisine : 19 DEGRES\nSIMULATION DE PRESENCE ACTIVEE';
  assert.equal(run('analyze(sample).rows.length'),10);
  run('save(s=>mergeReport(s,analyze(sample).rows,new Date().toISOString()))');
  run('save(s=>mergeReport(s,analyze(sample).rows,new Date().toISOString()))');
  assert.equal(run('site().devices.length'),2);
  assert.equal(run('site().scenes[0].sms'),'nuit');
  assert.equal(run('site().people.length'),1);
  assert.equal(run('shareData(false).sites[0].reports.length'),0);
  assert.equal(run('site().reports.length'),10);
  assert.equal(run("simplePlan(site().reports.find(x=>x.kind==='Programme')).time"),'08:00');
  run("save(s=>s.language='English');go(3);save(s=>s.language='Français');go(0)");
  assert.equal(run("segments('^'.repeat(81))"),'GSM-7 · 2 SMS estimés');
  assert.equal(run("segments('😀'.repeat(36))"),'Unicode · 2 SMS estimés');
  assert.equal(run("overlaps({day:'Chaque lundi',time:'22:00',end:'05:00'},{day:'Chaque mardi',time:'04:00'})"),true);
  assert.equal(run("overlaps({day:'Chaque lundi',time:'22:00',end:'05:00'},{day:'Chaque mardi',time:'05:00'})"),false);
  env.file=await run("seal(state,'phrase test 123')");
  const clear=await run("unseal(file,'phrase test 123')");
  assert.equal(JSON.stringify(clear),stored);
  await assert.rejects(run("unseal(file,'incorrect')"));
  run("device(0)");click('Supprimer de l’application');
  assert.equal(run('site().devices.length'),1);
  ids.undo.children[0].onclick();
  assert.equal(run('site().devices.length'),2);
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
Promise.all([test('iPhone'),test('Android'),worker()]).catch(e=>{console.error(e);process.exitCode=1});
