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
  const payload={website:'13283405-05de-4787-84f5-2c279dfe8534',hostname:'gusprojects.github.io',url:'/praktiki/003/',name:'practice_003_'+name};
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

const $ = selector => document.querySelector(selector);
const screenBody = $('#screen');
const practice = $('#practice');
const promptBox = $('#prompt');
const store = localRecords('guide-life.003.v1');
const initial = () => ({ draft: null, plan: null });
let data = store.read() || initial();
let current, noticeTimer;
const save = () => store.save(data);
const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const storageHint = inApp ? 'Только в приложении' : 'Только в этом браузере';
const esc = text => String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const button = (id, text, css='secondary') =>
  `<button type="button" class="${css}" data-act="${id}">${text}</button>`;
const main = (id, text) => button(id, text, 'primary');
const minor = (...buttons) => `<div class="minor">${buttons.join('')}</div>`;
const actions = (...buttons) => `<div class="stack">${buttons.join('')}</div>`;
const planLink = () => data.plan ? button('view','К плану') : '';
const lines = raw => raw.split('\n').map(s => s.trim()).filter(Boolean);

function notice(message) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  noticeTimer = setTimeout(() => $('#notice').textContent = '', 2600);
}

function show(id, content, sunsetMode=false) {
  const first = !current;
  const sky = $('.sky');
  const origin = sky.getBoundingClientRect().top;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && !!sky.animate;
  const closingDay = current === 'review' && id === 'done';
  if (closingDay && motion) {
    const old = screenBody.cloneNode(true);
    const rect = screenBody.getBoundingClientRect();
    old.removeAttribute('id');
    old.inert = true;
    Object.assign(old.style,{position:'fixed', left:rect.left+'px', top:rect.top+'px',
      width:rect.width+'px', textAlign:'left', overflowWrap:'anywhere', pointerEvents:'none'});
    document.body.append(old);
    const dissolve = old.animate([{opacity:1},{opacity:0,transform:'translateY(-16px)'}],
      {duration:440,easing:'ease-in-out',fill:'forwards'});
    dissolve.onfinish = () => old.remove();
  }
  const stage = ['input','step','review'].indexOf(id)+1;
  const meter = $('.step');
  meter.hidden = !stage;
  $('#intro').hidden = id !== 'input';
  if (stage) {
    meter.querySelector('span').textContent = 'Шаг '+stage+' из 3';
    meter.querySelector('progress').value = stage;
  }
  current = id;
  practice.classList.toggle('evening', sunsetMode);
  window.sunset(sunsetMode, first);
  screenBody.innerHTML = content;
  screenBody.querySelectorAll('.grow').forEach(grow);
  if (motion) {
    sky.getAnimations().forEach(a=>a.cancel());
    screenBody.getAnimations().forEach(a=>a.cancel());
    if (!first) window.scrollTo(0,0);
    const dy = origin - sky.getBoundingClientRect().top;
    if (!first && Math.abs(dy)<innerHeight*.55) {
      sky.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],
        {duration:closingDay ? 960 : 440,easing:'cubic-bezier(.35,0,.12,1)'});
    }
    screenBody.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
      {duration:closingDay ? 720 : 360,delay:closingDay ? 475 : 0,fill:'backwards',easing:'ease-out'});
  }
  if (!first) {
    const heading = screenBody.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}

function grow(field) {
  field.style.height = 'auto';
  field.style.height = field.scrollHeight+2+'px';
}
function home() {
  if (data.draft) {
    show('home', `<h1>Продолжим?</h1><p class="sub">У тебя есть незаконченный план.</p>
      ${actions(main('resume','Продолжить'), minor(button('fresh','Новый план'),planLink()))}`);
  } else if (data.plan) {
    review(true);
  } else inputView();
}
function rowHTML(text, slot = -1) {
  return `<li class="entry" data-slot="${slot}">
    <span aria-hidden="true"></span>
    <textarea class="grow thought" rows="1" enterkeyhint="next" autocomplete="off" spellcheck="false" placeholder="Например, доклад">${esc(text)}</textarea>
    <button type="button" data-act="remove" class="remove">×</button>
  </li>`;
}
function numberRows() {
  document.querySelectorAll('.entry').forEach((row, i) => {
    row.firstElementChild.textContent = (i+1)+'.';
    row.querySelector('textarea').setAttribute('aria-label','Дело '+(i+1));
    row.querySelector('button').setAttribute('aria-label','Удалить пункт '+(i+1));
  });
}
function inputView() {
  // Keep the original newline-separated storage format for older drafts.
  const rows = (data.draft?.raw || '').split('\n');
  const draft = data.draft;
  const pool = new Set(draft?.items.map((_,i)=>i));
  const slots = draft?.slots || rows.map(text=>{
    const index = [...pool].find(i=>draft.items[i].text===text.trim());
    pool.delete(index);
    return index ?? -1;
  });
  show('input', `<h1 id="thought">Какие дела на завтра?</h1>
    <div class="fields">
      <ol class="entries" aria-labelledby="thought">${rows.map((text,i)=>rowHTML(text,slots[i])).join('')}</ol>
      <div class="entry-tools">
        <button type="button" data-act="add"><span aria-hidden="true">+</span> Ещё дело</button>
        <span class="small" id="saved">${store.failed ? '' : storageHint}</span>
      </div>
    </div>
    ${actions(main('parse','Назначить время'),planLink())}`);
  numberRows();
}
function readRows() {
  return Array.from(document.querySelectorAll('.thought'), field => field.value).join('\n');
}
function saveRows() {
  const raw = readRows();
  const slots = Array.from(document.querySelectorAll('.entry'), row=>Number(row.dataset.slot));
  data.draft = raw.trim() || data.draft?.items.length ? {...data.draft, slots, items:data.draft?.items || [], raw, stage:'input'} : null;
  $('#saved').textContent = save() && !store.failed ?
    (data.draft ? (inApp ? 'Сохранено на устройстве' : 'Сохранено в браузере') : storageHint) : '';
}
function focusRow(row) {
  const field = row.querySelector('textarea');
  field.focus({preventScroll:true});
  row.scrollIntoView({block:'nearest'});
}
function addRow() {
  const list = $('.entries');
  list.insertAdjacentHTML('beforeend', rowHTML(''));
  numberRows();
  focusRow(list.lastElementChild);
  saveRows();
}
function removeRow(row) {
  const neighbor = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  numberRows();
  focusRow(neighbor);
  saveRows();
}
function nextRow(event) {
  if (event.isComposing || !event.target.matches('.thought')) return;
  event.preventDefault();
  const next = event.target.closest('li').nextElementSibling;
  if (next) focusRow(next);
  else addRow();
}
function startDay() {
  data.draft = null;
  save();
  inputView();
}
function parse() {
  const texts = lines(readRows());
  if (!texts.length) {
    $('.thought').focus();
    return notice('Добавь хотя бы одно дело');
  }
  const d = data.draft;
  // Keep a row's schedule even when its title changes or duplicate rows are removed.
  const old = d.items;
  d.slots = [];
  d.items = [];
  for (const row of document.querySelectorAll('.entry')) {
    const text = row.querySelector('textarea').value.trim();
    d.slots.push(text ? d.items.length : -1);
    if (!text) continue;
    const previous = old[Number(row.dataset.slot)];
    d.items.push(previous ? {...previous,text} : {text,action:'',date:tomorrow(),time:'',place:'',skip:false});
  }
  step(0);
}
function dayString(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate()+1);
  return dayString(date);
}
// At 23:59 the earliest available minute is already tomorrow.
function earliestDay() {
  return dayString(new Date(Date.now()+60000));
}
function validDay(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= earliestDay() &&
    dayString(new Date(value+'T12:00')) === value;
}
function upcoming(date, time) {
  if (!validDay(date) || !clockTime(time)) return false;
  time = clockTime(time);
  const when = new Date(date+'T'+time);
  // Reject nonexistent local times during a daylight-saving transition.
  return when > new Date() && dayString(when) === date &&
    when.getHours() === Number(time.slice(0,2)) && when.getMinutes() === Number(time.slice(3));
}
// Keep the numeric keyboard and 24-hour display even on devices set to AM/PM.
function clockTime(value) {
  const raw = String(value || '').trim().replace(/[.,]/g,':');
  const parts = raw.match(/^([01]?\d|2[0-3]):?([0-5]\d)$/);
  return parts ? parts[1].padStart(2,'0')+':'+parts[2] : null;
}
function validateSchedule(fields) {
  const {date,time} = fields;
  date.min = earliestDay();
  date.setCustomValidity(validDay(date.value) ? '' : 'Выбери доступную дату в календаре.');
  const complete = clockTime(time.value);
  let message = '';
  if (!complete) message = 'Введи время от 00:00 до 23:59, например 18:30.';
  else if (validDay(date.value) && !upcoming(date.value,complete)) message = 'Выбери время в будущем.';
  time.setCustomValidity(message);
  return date.validity.valid && time.validity.valid;
}
function step(index) {
  const d = data.draft;
  d.index = index;
  d.stage = 'step';
  const item = d.items[index];
  if (item.date == null || (item.date === '' && !item.dateEdited)) item.date = tomorrow();
  save();
  const next = index+1 === d.items.length ? 'К плану' : 'Дальше';
  show('step', `<h1>${esc(item.text)}</h1>
    <form id="answer" autocomplete="off" novalidate>
      <div class="fields">
        <label>С чего начнёшь?<textarea rows="1" class="grow" name="action" required placeholder="Одно конкретное действие">${esc(item.action)}</textarea></label>
        <div class="dates">
          <label>Когда?<input aria-label="Дата" type="date" name="date" required min="${earliestDay()}" max="9999-12-31" value="${esc(item.date)}"></label>
          <label>Время (24 ч)<input type="text" name="time" inputmode="numeric" placeholder="09:30" required value="${esc(item.time)}"></label>
        </div>
        <label>Где? Можно пропустить<input name="place" value="${esc(item.place)}"></label>
      </div>
      ${actions(`<button class="primary">${next}</button>`,
        minor(button('back','Назад'),button('skip','Оставить заметкой')))}
    </form>`);
  validateSchedule($('#answer').elements);
}
function advance(skip) {
  const d = data.draft;
  const item = d.items[d.index];
  const form = $('#answer');
  if (!skip) {
    if (!form.elements.action.value.trim()) {
      form.elements.action.focus();
      return notice('Введи действие или оставь заметку');
    }
    if (!validateSchedule(form.elements)) return form.reportValidity();
    Object.assign(item,Object.fromEntries(new FormData(form)));
    item.time = clockTime(item.time);
  }
  item.skip = skip;
  if (d.index+1 < d.items.length) step(d.index+1);
  else review();
}
function formatDay(item) {
  const date = new Date(item.date+'T12:00');
  const day = item.date === tomorrow() ? 'Завтра' : item.date === dayString(new Date()) ? 'Сегодня'
    : date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'});
  return day;
}
function ordered(items) {
  return items.filter(i => !i.skip).sort((a,b)=>Number(!!a.completed)-Number(!!b.completed)||(a.date+a.time).localeCompare(b.date+b.time));
}
function review(saved=false) {
  const d = saved ? data.plan : data.draft;
  if (!saved && !checkDraftTimes()) return;
  if (!saved) { d.stage='review'; save(); }
  const entries = ordered(d.items);
  const notes = d.items.filter(i=>i.skip);
  const body = entries.map(item => {
    const index = d.items.indexOf(item);
    const check = saved ? `<label class="task-check"><input type="checkbox" data-complete="${index}" aria-label="${esc(item.text)} в ${esc(item.time)}" ${item.completed?'checked':''}></label>` : '';
    return `<div class="plan${saved?' checkable':''}${item.completed?' completed':''}" data-task="${index}">${check}<time datetime="${esc(item.date)}T${esc(item.time)}">${esc(item.time)}</time>
      <div><h2>${esc(item.text)}</h2>
      ${item.action.trim()!==item.text.trim()?`<p>${esc(item.action)}</p>`:''}
      <p class="sub">${esc(formatDay(item))}${item.place.trim()?' · '+esc(item.place):''}</p></div></div>`;
  }).join('');
  const thoughts = notes.length ? `<div class="notes"><h2>Заметки</h2>
    ${notes.map(item=>`<p>${esc(item.text)}</p>`).join('')}</div>` : '';
  const controls = saved ? actions(data.draft ? main('resume','Продолжить черновик') : main('fresh','Новый план'),button('copy','Скопировать план'))
    : actions(main('finish','Сохранить план'),minor(button('edit','Изменить'),button('copy','Скопировать план')));
  const tomorrowOnly = entries.length && entries.every(i=>i.date===tomorrow());
  const title = saved ? (tomorrowOnly ? 'План на завтра' : 'Мой план') : 'Проверь план';
  show(saved?'view':'review', `<h1>${title}</h1>`+`<div class="schedule">${body}</div>`+thoughts+controls);
}

function toggleTask(box) {
  const index = Number(box.dataset.complete);
  const items = data.plan.items;
  const group = box.closest('.schedule');
  const rows = Array.from(group.children);
  const before = new Map(rows.map(row=>[row,row.getBoundingClientRect().top]));
  const byItem = new Map(rows.map(row=>[items[Number(row.dataset.task)],row]));
  items[index].completed = box.checked;
  save();
  const active = byItem.get(items[index]);
  active.classList.toggle('completed',box.checked);
  const sequence = ordered(items).map(item=>byItem.get(item));
  const next = sequence[sequence.indexOf(active)+1] || null;
  if (active.nextElementSibling !== next) group.insertBefore(active,next);
  if (document.activeElement !== box) box.focus({preventScroll:true});
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const row of rows) {
    row.getAnimations?.().forEach(animation=>animation.cancel());
    const dy = before.get(row)-row.getBoundingClientRect().top;
    if (motion && dy && row.animate) {
      row.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],
        {duration:row===active?420:320,easing:'cubic-bezier(.22,.72,.18,1)'});
    }
  }
}
function checkDraftTimes() {
  const index = data.draft.items.findIndex(item => !item.skip && !upcoming(item.date,item.time));
  if (index < 0) return true;
  step(index);
  notice('Обнови дату и время для этого дела.');
  return false;
}
function finish() {
  if (!checkDraftTimes()) return;
  data.plan = {items:data.draft.items.map(item=>item.skip ? {text:item.text,skip:true} : item)};
  data.draft = null;
  save();
  practiceStat('completed');
  done();
}
function done() {
  const entries = ordered(data.plan.items);
  const title = store.failed ? 'План готов' : entries.length && entries.every(i=>i.date===tomorrow()) ? 'План на завтра сохранён' : 'План сохранён';
  const summary = entries.length ? 'Первое дело — '+formatDay(entries[0]).toLowerCase()+' в '+entries[0].time+'.' : 'Все записи в заметках.';
  show('done', `<h1>${title}</h1><p class="muted">${esc(summary)}</p>
    ${actions(main('view','К плану'),button('fresh','Новый план'))}`,true);
}
function resume() {
  const draft = data.draft;
  if (draft.stage === 'step') step(draft.index);
  else if (draft.stage === 'review') review();
  else inputView();
}

function textOf(record) {
  if (!record) return '';
  const planned = ordered(record.items).map(i=>
    `${i.completed?'✓ ':''}${i.date} ${i.time} — ${i.text}${i.text===i.action?"":" — "+i.action}${i.place ? ' ('+i.place+')' : ''}`);
  const notes = record.items.filter(i => i.skip).map(i=>i.text);
  return [...planned,...(notes.length ? ['Заметки',...notes] : [])].join('\n');
}
async function copy(text) {
  if (!text) return notice('Пока нет записей');
  try {
    await navigator.clipboard.writeText(text);
    if (promptBox.open) promptBox.close();
    notice('Скопировано');
  } catch {
    promptBox.innerHTML = `<h2 id="question">Скопируй текст</h2>
      <textarea aria-label="Текст для копирования" readonly>${esc(text)}</textarea>
      ${actions(button('cancel','Закрыть','next'))}`;
    if (!promptBox.open) promptBox.showModal();
    promptBox.querySelector('textarea').select();
  }
}
function ask(title, description, action, label, extra='') {
  promptBox.innerHTML=`<h2 id="question">${title}</h2><p>${description}</p>
    ${actions(button('cancel','Отмена','next'),extra,button(action,label,'danger'))}`;
  promptBox.showModal();
}
document.addEventListener('keydown', event => {
  if (event.key === 'Enter') nextRow(event);
});
document.addEventListener('beforeinput', event => {
  if (event.cancelable && ['insertLineBreak','insertParagraph'].includes(event.inputType)) nextRow(event);
});
document.addEventListener('input', event => {
  const el = event.target;
  if (el.matches('.thought')) {
    // A pasted list becomes separate, editable entries.
    if (el.value.includes('\n')) {
      const [first,...more] = el.value.split('\n');
      el.value = first;
      let row = el.closest('li');
      for (const text of more) {
        row.insertAdjacentHTML('afterend',rowHTML(text));
        row = row.nextElementSibling;
        grow(row.querySelector('textarea'));
      }
      numberRows();
      focusRow(row);
    }
    grow(el);
    saveRows();
  } else if (el.form?.id === 'answer') {
    if (el.classList.contains('grow')) grow(el);
    persistField(el);
  }
});
function persistField(el) {
  if (current !== 'step' || el.form?.id !== 'answer' || !el.name) return;
  const item = data.draft.items[data.draft.index];
  if (el.name === 'date') item.dateEdited = true;
  item[el.name] = el.value;
  if (el.name === 'time' || el.name === 'date') validateSchedule(el.form.elements);
  save();
}
document.addEventListener('focusout', event => {
  const el = event.target;
  if (el.form?.id !== 'answer' || el.name !== 'time') return;
  const time = clockTime(el.value);
  if (time) el.value = time;
  persistField(el);
});
document.addEventListener('change', event => {
  const el = event.target;
  if (el.matches('[data-complete]')) toggleTask(el);
  else persistField(el);
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'answer') return;
  event.preventDefault();
  advance(false);
});
document.addEventListener('click', event => {
  const act = event.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const d = data.draft;
  switch (act) {
    case 'about': $('#about').showModal(); break;
    case 'cancel': promptBox.close(); break;
    case 'view': review(true); break;
    case 'resume': resume(); break;
    case 'fresh':
      if (d) ask('Удалить черновик?', 'Чтобы начать новый план, нужно удалить текущий черновик.','start','Удалить черновик');
      else startDay();
      break;
    case 'start': promptBox.close(); startDay(); break;
    case 'add': addRow(); break;
    case 'remove': removeRow(event.target.closest('li')); break;
    case 'parse': parse(); break;
    case 'back':
      if (d.index) step(d.index-1);
      else { d.stage='input'; save(); inputView(); }
      break;
    case 'skip': advance(true); break;
    case 'edit': d.stage='input'; save(); inputView(); break;
    case 'finish':
      if (data.plan) ask('Заменить прошлый план?','На устройстве останется только новый план.',
        'replace','Заменить',button('old','Скопировать прошлый план'));
      else finish();
      break;
    case 'replace': promptBox.close(); finish(); break;
    case 'copy': copy(textOf(current==='view'?data.plan:d)); break;
    case 'old': copy(textOf(data.plan)); break;
    case 'backup': copy([d?.raw,textOf(d),textOf(data.plan)].filter(Boolean).join('\n\n')); break;
    case 'delete':
      $('#about').close();
      ask('Удалить записи?','Черновик и последний план исчезнут из локального хранилища.','erase','Удалить записи');
      break;
    case 'erase':
      promptBox.close();
      data=initial();
      const deleted=store.erase();
      home();
      notice(deleted?'Записи удалены':'Браузер не подтвердил удаление');
      break;
  }
});
window.addEventListener('pageshow', event => {
  if (event.persisted && !store.failed) { data=store.read()||initial(); home(); }
});
home();
initPracticeStats();
