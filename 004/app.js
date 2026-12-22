'use strict';
// Optional, cookieless usage counts; never read or send practice records.
const statsKey = 'praktiki.analytics-consent.v2';
const statsPolicyVersion = '2026-12-22';
const statsConsentDuration = 180*24*60*60*1000;
const statsOpt = document.getElementById('stats-opt');
function statsDecision() {
  try {
    const record=JSON.parse(localStorage.getItem(statsKey));
    if (!record || record.version!==statsPolicyVersion || !Number.isFinite(record.at)) return null;
    if (record.granted===false) return record;
    if (record.granted===true && record.at<=Date.now() && Date.now()-record.at<statsConsentDuration) return record;
  } catch {}
  return null;
}
const statsAllowed = () => statsDecision()?.granted===true && navigator.doNotTrack!=='1' && !navigator.globalPrivacyControl;
function practiceStat(name) {
  if (!statsAllowed() || !navigator.onLine || location.hostname!=='gusprojects.github.io') return;
  if (name!=='opened' && name!=='completed' && name!=='consent_v2') return;
  const payload={website:'13283405-05de-4787-84f5-2c279dfe8534',hostname:'gusprojects.github.io',url:'/praktiki/004/',name:'practice_004_'+name};
  fetch('https://gateway.umami.is/api/send',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify({type:'event',payload})}).catch(()=>{});
}
function initPracticeStats() {
  const settingsOpt=document.getElementById('stats-settings-opt');
  const prompt=statsOpt?.closest('.stats-choice');
  const decline=document.getElementById('stats-decline');
  if (!statsOpt || !settingsOpt || !prompt || !decline) return;
  let opened=false;
  const blocked=()=>navigator.doNotTrack==='1'||!!navigator.globalPrivacyControl;
  function recordChoice(granted) {
    if (granted && blocked()) return;
    let saved=false;
    try {
      localStorage.setItem(statsKey,JSON.stringify({granted,version:statsPolicyVersion,at:Date.now()}));
      saved=true;
    } catch {}
    if (saved && granted) practiceStat('consent_v2');
    sync();
  }
  function sync() {
    const enabled=statsAllowed();
    statsOpt.checked=settingsOpt.checked=enabled;
    statsOpt.disabled=settingsOpt.disabled=blocked();
    prompt.hidden=Boolean(statsDecision())||blocked();
    if (enabled && !opened && navigator.onLine) {
      opened=true;
      practiceStat('opened');
    }
  }
  for (const input of [statsOpt,settingsOpt]) input.addEventListener('change',()=>recordChoice(input.checked));
  decline.addEventListener('click',()=>recordChoice(false));
  window.addEventListener('storage',event=>{if(event.key===statsKey||event.key===null)sync()});
  window.addEventListener('online',sync);
  window.addEventListener('pageshow',sync);
  sync();
}

const $=id=>document.getElementById(id);
const reasons=[
 ['Не знаю, с чего начать','Найди один вопрос, без ответа на который трудно двигаться дальше. Запиши его или задай тому, кто может помочь.','Выписать из задания требования к докладу'],
 ['Задача слишком большая','Выбери маленькую часть, которую можно закончить за один подход. Остальное пока оставь.','Написать заголовок первого слайда'],
 ['Боюсь сделать плохо','Сделай черновик, который увидишь только ты. Исправить его можно позже.','Набросать три мысли для вступления'],
 ['Мне неприятно этим заниматься','Начни с самой терпимой части. Например, подготовь то, что понадобится для работы.','Собрать квитанции в одну папку'],
 ['Постоянно отвлекаюсь','Убери один источник отвлечения и оставь перед собой то, с чем будешь работать.','Закрыть лишние вкладки и открыть конспект']
];
const key='praktiki-004:'+new URL('.',location.href).pathname;
const fresh=()=>({stage:'task',task:'',reason:0,action:'',last:''});
let s=fresh();
function warn(){ $('warning').hidden=false;$('warning').textContent='Сохранение недоступно. При закрытии страницы записи могут исчезнуть.' }
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(data && ['task','reason','action','do','done','next'].includes(data.stage)&&reasons[data.reason]&&['task','action','last'].every(k=>typeof data[k]==='string'))s=data;
}catch{warn()}
function save(){try{if(s.stage==='end')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(s))}catch{warn()}}
const form=$('flow');
function go(stage){s.stage=stage;save();render();form.querySelector('h1').focus()}
function render(){
 const [reason,hint,example]=reasons[s.reason];
 form.replaceChildren();form.onsubmit=e=>e.preventDefault();
 function add(tag,text,cls=''){const el=document.createElement(tag);el.className=cls;el.textContent=text;form.append(el);return el}
 function title(text){const h=add('h1',text);h.id='title';h.tabIndex=-1}
 function card(label,text){const el=add('div',text,'card');const b=document.createElement('strong');b.textContent=label;el.prepend(b)}
 function button(label,fn,cls=''){const b=add('button',label,cls);b.type='button';b.onclick=fn;return b}
 function back(stage){button('Назад',()=>go(stage),'link')}
 function field(name,placeholder,label,next){
  const input=add('textarea','');input.value=s[name];input.maxLength=500;input.rows=3;input.placeholder='Например, '+placeholder;input.setAttribute('aria-labelledby','title');
  const submit=add('button',label);submit.type='submit';submit.disabled=!input.value.trim();
  input.oninput=()=>{s[name]=input.value;submit.disabled=!input.value.trim();save()};
  form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;
   s[name]=input.value.trim();go(next)};
 }
 const step=['task','reason','action'].indexOf(s.stage)+1;
 $('intro').hidden=!step;
 if(step){
  const line=add('div','Шаг '+step+' из 3','step');
  const progress=document.createElement('progress');progress.max=3;progress.value=step;progress.setAttribute('aria-label','Подготовка');line.append(progress)
 }
 switch(s.stage){
 case 'task':
  title('Что ты откладываешь?');
  field('task','подготовиться к экзамену','Далее','reason');break;
 case 'reason':
  title('Что мешает начать?');add('p',s.task,'muted');
  reasons.forEach(([label],i)=>button(label,()=>{s.reason=i;go('action')},'choice'));back('task');break;
 case 'action':
  title('Что сделаешь первым?');add('p',s.task,'muted');card(reason,hint);
  field('action',example,'Начать','do');back('reason');break;
 case 'next':
  title('Какой шаг дальше?');add('p',s.task,'muted');card('Уже сделано',s.last);
  field('action','записать первый тезис','Начать','do');back('done');break;
 case 'do':
  title('Сейчас одно действие');add('p',s.task,'muted');card('Твой шаг',s.action);
  button('Выполнено',()=>{if(!s.last)practiceStat('completed');s.last=s.action;s.action='';go('done')});
  button('Изменить действие',()=>go(s.last?'next':'action'),'link');break;
 case 'done':
  title('Шаг выполнен');card(s.task,s.last);add('p','Можно продолжить или на этом остановиться.','muted');
  button('Следующий шаг',()=>go('next'));button('Завершить работу',()=>{s=fresh();go('end')},'secondary');add('p','При завершении запись удалится с устройства.','note');break;
 case 'end':
  title('На этом всё');add('p','Ты сделал первый шаг.','muted');button('Начать другое дело',()=>go('task'));break;
 }
}
render();
initPracticeStats();
$('science').onclick=()=>$('research').showModal();
const ua=navigator.userAgent;
const apple=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
const tg=/Telegram/i.test(ua)||/tgWebApp/i.test(location.hash)||!!window.Telegram?.WebApp;
$('telegram').hidden=!tg;$('ios').hidden=android;$('android').hidden=apple;$('desktop').hidden=apple||android;
const mode=matchMedia('(display-mode: standalone)');
let promptEvent,installed=false;
function visibility(){ $('install').hidden=installed||mode.matches||!!navigator.standalone }
visibility();mode.addEventListener?.('change',visibility);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e});
window.addEventListener('appinstalled',()=>{installed=true;visibility();promptEvent=null});
$('install').onclick=async()=>{
 if(promptEvent&&!tg){const request=promptEvent;promptEvent=null;try{await request.prompt();return}catch{}}
 $('guide').showModal()
};
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').catch(()=>{const w=$('warning');w.hidden=false;w.textContent+=' Не удалось включить офлайн-режим. Обнови страницу с интернетом.'})
}
