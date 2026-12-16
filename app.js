'use strict';
const $ = id => document.getElementById(id);
const key = 'domethic.myha.v1';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Exemples à adapter à la configuration de la centrale.
const presets = {
  'Alarme intrusion': [['Activer','Active l’alarme'],['Désactiver','Désactive l’alarme']],
  'Chauffage · fil pilote (Mixte / Pro)': [
    ['Confort','Mets le chauffage en mode confort'],['Éco','Mets le chauffage en mode éco'],
    ['Hors gel','Mets le chauffage en mode hors gel'],['Arrêt','Éteins le chauffage']],
  'Volets': [['Ouvrir','Ouvre les volets'],['Fermer','Ferme les volets']],
  'Portail': [['Ouvrir','Ouvre le portail']],
  'Éclairage': [['Allumer','Allume la lampe'],['Éteindre','Éteins la lampe']],
  'Maintien à domicile · scénario personnel': [['Surveillance','Active la surveillance']],
  'Résidence secondaire · scénarios': [['Départ','Je pars'],['Retour','Je rentre']],
  'Camping-car / bateau': [['Allumer','Allume la pompe'],['Éteindre','Éteins la pompe']]
};
for (const name of Object.keys(presets)) $('preset').add(new Option(name,name));

const validPhone = value => /^\+?[0-9]{8,15}$/.test(value);
const clean = (s,max) => typeof s === 'string' && s.trim() && s.length <= max && !/[\x00-\x1f]/.test(s);

// Reconstruire les données importées sans reprendre de propriétés inattendues.
function validate(data) {
  if (data.version !== 1 || typeof data.phone !== 'string' ||
      (data.phone && !validPhone(data.phone)) || !Array.isArray(data.devices) ||
      data.devices.length > 200) throw Error('Format ou numéro invalide.');
  const devices = data.devices.map(({name,actions}) => {
    if (!clean(name,50) || !Array.isArray(actions) || !actions.length || actions.length > 12)
      throw Error('Équipement invalide.');
    return {name, actions: actions.map(([label,sms]) => {
      if (!clean(label,25) || !clean(sms,320)) throw Error('Commande invalide.');
      return [label,sms];
    })};
  });
  return {version:1,phone:data.phone,devices};
}
let state = {version:1,phone:'',devices:[]};
let readError = false;
try {
  const raw = localStorage.getItem(key);
  if (raw !== null) state = validate(JSON.parse(raw));
} catch {
  readError = true;
  alert('Lecture des données impossible. Vérifiez le stockage ou restaurez une sauvegarde.');
}
function commit(candidate) {
  try {
    const next = validate(candidate);
    if (readError && !confirm('Remplacer les données locales illisibles ?')) return;
    localStorage.setItem(key,JSON.stringify(next));
    readError = false;
    state = next;
    render();
    document.querySelector('dialog[open]')?.close();
  } catch (e) { alert('Enregistrement impossible. ' + e.message); }
}

function element(tag,text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function render() {
  $('number').textContent = state.phone || 'Configurer Myha';
  $('settings').textContent = state.phone ? 'Modifier le numéro' : 'Ajouter le numéro';
  const cards = $('cards');
  cards.replaceChildren();
  if (!state.devices.length) {
    const empty = element('div','');
    empty.className = 'empty';
    const start = element('button','Créer ma première fiche');
    start.onclick = () => edit();
    empty.append(element('h3','Que voulez-vous piloter ?'),
      element('p','Ajoutez votre alarme, vos volets ou votre chauffage pour retrouver ici vos commandes SMS.'),start);
    cards.append(empty);
  }
  state.devices.forEach(({name,actions},index) => {
    const card = element('article','');
    const heading = element('div','');
    heading.className = 'row';
    const modify = element('button','Modifier');
    modify.onclick = () => edit(index);
    heading.append(element('h3',name),modify);
    const buttons = element('div','');
    buttons.className = 'actions';
    for (const [label,sms] of actions) {
      // Un lien natif garde le geste utilisateur, y compris en mode autonome.
      const link = element(state.phone ? 'a' : 'button',label);
      if (state.phone) link.href = 'sms:' + state.phone + (ios ? '&body=' : '?body=') + encodeURIComponent(sms);
      else link.onclick = configure;
      link.title = sms;
      link.setAttribute('aria-label',name + ' · ' + label + ' · SMS : ' + sms);
      buttons.append(link);
    }
    card.append(heading,buttons);
    cards.append(card);
  });
}
function configure() {
  $('phone').value = state.phone;
  $('sim').showModal();
}
$('settings').onclick = configure;
$('phoneForm').onsubmit = event => {
  event.preventDefault();
  const phone = $('phone').value.replace(/[\s().-]/g,'');
  if (!validPhone(phone)) return alert('Saisissez 8 à 15 chiffres, précédés éventuellement de +.');
  commit({...state,phone});
};
$('guide').onclick = () => $('help').showModal();
$('backup').onclick = () => $('save').showModal();
document.querySelectorAll('.close').forEach(button => button.onclick = () => button.closest('dialog').close());

let current;
function appendAction(label='',sms='') {
  const fields = $('fields');
  if (fields.childElementCount >= 12) return alert('Maximum de 12 commandes par fiche.');
  const group = element('fieldset','');
  for (const [caption,value,max] of [['Nom du bouton',label,25],['Texte exact du SMS',sms,320]]) {
    const wrapper = element('label',caption);
    const input = document.createElement('input');
    input.required = true;
    input.maxLength = max;
    input.value = value;
    wrapper.append(input);
    group.append(wrapper);
  }
  const drop = element('button','Retirer cette commande');
  drop.type = 'button';
  drop.onclick = () => {
    if (fields.childElementCount === 1) return alert('Gardez au moins une commande.');
    group.remove();
  };
  group.append(drop);
  fields.append(group);
}
function edit(index=-1) {
  current = index;
  const item = state.devices[index];
  $('title').textContent = item ? 'Modifier la fiche' : 'Nouvelle fiche';
  $('remove').hidden = !item;
  $('device').value = item?.name || '';
  $('preset').value = '';
  $('fields').replaceChildren();
  for (const pair of item?.actions || [['','']]) appendAction(...pair);
  $('editor').showModal();
  $('editor').scrollTop = 0;
}
$('add').onclick = () => edit();
$('more').onclick = () => appendAction();
$('preset').onchange = event => {
  const model = event.target.value;
  if (!model) return;
  if ([...$('fields').querySelectorAll('input')].some(i => i.value) &&
      !confirm('Remplacer les commandes de cette fiche par le modèle ?')) {
    event.target.value = '';
    return;
  }
  $('fields').replaceChildren();
  presets[model].forEach(pair => appendAction(...pair));
};
$('deviceForm').onsubmit = event => {
  event.preventDefault();
  const devices = [...state.devices];
  const actions = [...$('fields').children].map(group =>
    [...group.querySelectorAll('input')].map(input => input.value.trim()));
  if (current < 0 && devices.length >= 200) return alert('Maximum de 200 fiches.');
  devices[current < 0 ? devices.length : current] = {name:$('device').value.trim(),actions};
  commit({...state,devices});
};
$('remove').onclick = () => {
  if (confirm('Supprimer la fiche « ' + state.devices[current].name + ' » ?'))
    commit({...state,devices:state.devices.filter((_,i) => i !== current)});
};

// Sauvegarde locale sans transfert réseau.
$('download').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));
  link.download = 'myha-' + new Date().toISOString().slice(0,10) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),60000);
};
$('upload').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 6000000) throw Error();
    const next = validate(JSON.parse(await file.text()));
    if (confirm('Remplacer les données locales par cette sauvegarde ?\n' +
        (next.phone || 'Sans numéro') + ' · ' + next.devices.length + ' fiche(s)\nVérifiez les SMS avant envoi.')) commit(next);
  } catch { alert('Sauvegarde Myha invalide. Aucune modification.'); }
};
render();

async function prepareOffline() {
  try {
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    $('offline').textContent = '✓ Hors ligne disponible';
  } catch { $('offline').textContent = 'Mode hors ligne indisponible'; }
}
prepareOffline();
