'use strict';
// Le verrou d’interface est distinct du chiffrement des fichiers de sauvegarde.
const gateKey='domethic.myha.screen';
const encode64=buf=>{
  const data=new Uint8Array(buf);let binary='';
  for(let i=0;i<data.length;i+=16384)binary+=String.fromCharCode(...data.subarray(i,i+16384));
  return btoa(binary);
};
const decode64=text=>Uint8Array.from(atob(text),ch=>ch.charCodeAt(0));
async function derive(password,salt){
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,256);
}
async function seal(data,password){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const k=await crypto.subtle.importKey('raw',await derive(password,salt),'AES-GCM',false,['encrypt']);
  const bytes=new TextEncoder().encode(JSON.stringify(data));
  return {encrypted:'Myha-AES-GCM-1',salt:encode64(salt),iv:encode64(iv),body:encode64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,bytes))};
}
async function unseal(data,password){
  check(data.encrypted==='Myha-AES-GCM-1');
  const k=await crypto.subtle.importKey('raw',await derive(password,decode64(data.salt)),'AES-GCM',false,['decrypt']);
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(data.iv)},k,decode64(data.body));
  return JSON.parse(new TextDecoder().decode(clear));
}
function backupPassword(data=null){
  openForm(data?'Restaurer un fichier chiffré':'Sauvegarde chiffrée');
  form.append(el('p','Conservez votre mot de passe séparément. Il ne peut pas être récupéré.'));
  const pass=field('Mot de passe','',150,form,'password');
  const again=data?null:field('Confirmer le mot de passe','',150,form,'password');
  submit(async()=>{
    try{
      if(data){const raw=await unseal(data,pass.value);if(form.contains(pass))offer(raw)}
      else{
        if(pass.value.length<12||pass.value!==again.value)return alert('Utilisez au moins 12 caractères et confirmez le mot de passe.');
        const file=await seal(state,pass.value);
        if(form.contains(pass)){download(file,'myha-chiffre');modal.close()}
      }
    }catch{alert('Mot de passe incorrect, fichier altéré ou chiffrement indisponible.')}
  },data?'Déchiffrer':'Chiffrer et exporter');
}
async function gateMatches(pass,record){
  const lock=JSON.parse(record);
  return encode64(await derive(pass,decode64(lock.salt)))===lock.hash;
}
function gateSettings(){
  const old=localStorage.getItem(gateKey);
  openForm('Verrouillage local');
  form.append(el('p','Ce verrou masque l’interface au lancement et après une minute en arrière-plan. Les données du navigateur restent en clair. Conservez une sauvegarde chiffrée avant activation.'));
  const pass=field(old?'Mot de passe actuel':'Nouveau mot de passe','',150,form,'password');
  const again=old?null:field('Confirmation','',150,form,'password');
  submit(async()=>{
    try{
      if(old){
        if(!await gateMatches(pass.value,old))return alert('Mot de passe incorrect.');
        localStorage.removeItem(gateKey);
      }else{
        if(pass.value.length<8||pass.value!==again.value)return alert('Confirmez un mot de passe d’au moins 8 caractères.');
        const salt=crypto.getRandomValues(new Uint8Array(16));
        const hash=encode64(await derive(pass.value,salt));
        localStorage.setItem(gateKey,JSON.stringify({salt:encode64(salt),hash}));
      }
      location.reload();
    }catch{alert('Verrouillage indisponible.')}
  },old?'Désactiver le verrou':'Activer le verrou');
  if(old)form.append(btn('Verrouiller maintenant',()=>location.reload()));
}
function startProtected(start){
  let lock;
  try{lock=localStorage.getItem(gateKey)}catch{alert('Stockage local indisponible. Autorisez les données du site puis rechargez.');return}
  if(!lock){start();return}
  document.body.classList.add('protected');
  openForm('Déverrouiller Myha');
  $('close').hidden=true;
  modal.oncancel=e=>e.preventDefault();
  const pass=field('Mot de passe local','',150,form,'password');
  submit(async()=>{
    if(!await gateMatches(pass.value,lock))return alert('Mot de passe incorrect.');
    pass.value='';modal.oncancel=null;$('close').hidden=false;modal.close();
    document.body.classList.remove('protected');
    let hidden=0;
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){hidden=Date.now();document.body.classList.add('protected')}
      else if(hidden&&Date.now()-hidden>=60000)location.reload();
      else document.body.classList.remove('protected');
    });
    start();
  },'Ouvrir');
}
function segments(text){
  const gsm="@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
  const ext='^{}\\[~]|€\f';
  const units=Array.from(text,c=>gsm.includes(c)?1:ext.includes(c)?2:0);
  const unicode=units.includes(0),sizes=unicode?Array.from(text,c=>c.length):units;
  const length=sizes.reduce((a,b)=>a+b,0);
  const max=unicode?70:160,part=unicode?67:153;
  let n=length?1:0,used=0;
  if(length>max)for(const size of sizes){if(used+size>part){n++;used=0}used+=size}
  return (unicode?'Unicode':'GSM-7')+' · '+n+' SMS estimé'+(n>1?'s':'');
}
