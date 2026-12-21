'use strict';
const $ = selector => document.querySelector(selector);
const screenBody = $('#screen');
const practice = $('#practice');
const promptBox = $('#prompt');
const store = localRecords('guide-life.003.v1');
const initial = () => ({ draft: null, plan: null });
let data = store.read() || initial();
let current, previous, noticeTimer;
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
const planLink = () => data.plan ? button('view','Открыть план') : '';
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
    show('home', `<h1>Продолжим?</h1><p class="sub">Остался черновик разгрузки.</p>
      ${actions(main('resume','Продолжить'), minor(button('fresh','Начать заново'),planLink()))}`);
  } else if (data.plan) {
    show('home', `<h1>План сохранён</h1>${actions(main('fresh','Начать заново'), planLink())}`);
  } else inputView();
}
function rowHTML(text) {
  return `<li class="entry">
    <span aria-hidden="true"></span>
    <textarea class="grow thought" rows="1" enterkeyhint="next" autocomplete="off" spellcheck="false" placeholder="Дело или мысль">${esc(text)}</textarea>
    <button type="button" data-act="remove" class="remove">×</button>
  </li>`;
}
function numberRows() {
  document.querySelectorAll('.entry').forEach((row, i) => {
    row.firstElementChild.textContent = (i+1)+'.';
    row.querySelector('textarea').setAttribute('aria-label','Дело или мысль '+(i+1));
    row.querySelector('button').setAttribute('aria-label','Удалить пункт '+(i+1));
  });
}
function inputView() {
  // Keep the original newline-separated storage format for older drafts.
  const rows = (data.draft?.raw || '').split('\n');
  show('input', `<h1 id="thought">Что не выходит из головы?</h1>
    <div class="fields">
      <ol class="entries" aria-labelledby="thought">${rows.map(rowHTML).join('')}</ol>
      <div class="entry-tools">
        <button type="button" data-act="add"><span aria-hidden="true">+</span> Ещё дело</button>
        <span class="small" id="saved">${store.failed ? '' : storageHint}</span>
      </div>
    </div>
    ${actions(main('parse','Разобрать записи'),minor(button('rest','Сразу к отдыху'),planLink()))}`);
  numberRows();
}
function readRows() {
  return Array.from(document.querySelectorAll('.thought'), field => field.value).join('\n');
}
function saveRows() {
  const raw = readRows();
  data.draft = raw.trim() ? {...data.draft, items:data.draft?.items || [], raw, stage:'input'} : null;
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
    return notice('Запиши хотя бы одну мысль или перейди к отдыху');
  }
  const d = data.draft;
  // Match unchanged lines, including repeated ones, without assigning old answers to new thoughts.
  const pool = [...d.items];
  d.items = texts.map(text => {
    const match = pool.findIndex(item => item.text === text);
    return match < 0 ? {text, action:'',date:'',time:'',place:'',skip:false} : pool.splice(match,1)[0];
  });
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
  const when = new Date(date+'T'+time);
  // Reject nonexistent local times during a daylight-saving transition.
  return when > new Date() && dayString(when) === date &&
    when.getHours() === Number(time.slice(0,2)) && when.getMinutes() === Number(time.slice(3));
}
// Keep the numeric keyboard and 24-hour display even on devices set to AM/PM.
function clockTime(value) {
  const parts = value.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  return parts ? parts[1].padStart(2,'0')+':'+parts[2] : null;
}
function timeInput(value) {
  if (/^[3-9]\d{1,2}$/.test(value)) value = value.slice(0,1)+':'+value.slice(1);
  if (/^\d{3,4}$/.test(value)) value = value.slice(0,2)+':'+value.slice(2);
  if (value === '' || /^([01]?\d|2[0-3])(:([0-5]\d?)?)?$/.test(value)) return value;
  return null;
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
  item.date ||= tomorrow();
  if (!validDay(item.date)) item.date = '';
  item.time = timeInput(item.time) ?? '';
  if (clockTime(item.time) && !upcoming(item.date,clockTime(item.time))) item.time = '';
  save();
  const next = index+1 === d.items.length ? 'К плану' : 'Дальше';
  show('step', `<h1>${esc(item.text)}</h1>
    <form id="answer" autocomplete="off" novalidate>
      <div class="fields">
        <label>С чего начнёшь?<textarea rows="1" class="grow" name="action" required placeholder="Одно конкретное действие">${esc(item.action)}</textarea></label>
        <div class="dates">
          <label>Когда?<input aria-label="Дата" type="date" name="date" required min="${earliestDay()}" max="9999-12-31" value="${esc(item.date)}"></label>
          <label>Время (24 ч)<input type="text" name="time" inputmode="numeric" placeholder="ЧЧ:ММ" required value="${esc(item.time)}"></label>
        </div>
        <label>Где? Можно пропустить<input name="place" value="${esc(item.place)}"></label>
      </div>
      ${actions(`<button class="primary">${next}</button>`,
        minor(button('back','Назад'),button('skip','Оставить без плана')))}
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
      return notice('Введи действие или оставь запись без плана');
    }
    if (!validateSchedule(form.elements)) return form.reportValidity();
    Object.assign(item,Object.fromEntries(new FormData(form)));
    item.time = clockTime(item.time);
  }
  item.skip = skip;
  if (d.index+1 < d.items.length) step(d.index+1);
  else review();
}
function formatDate(item) {
  const date = new Date(item.date+'T12:00');
  const day = item.date === tomorrow() ? 'Завтра' : item.date === dayString(new Date()) ? 'Сегодня'
    : date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'});
  return day+' в '+item.time;
}
function ordered(items) {
  return items.filter(i => !i.skip).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
function review(saved=false) {
  const d = saved ? data.plan : data.draft;
  if (!saved && !checkDraftTimes()) return;
  if (!saved) { d.stage='review'; save(); }
  const entries = ordered(d.items);
  const notes = d.items.filter(i=>i.skip);
  const body = entries.map((item,i) => {
    const tag = i ? 'h2' : 'h1';
    return `<div class="plan"><p class="kicker">${esc(formatDate(item))}</p>
      <${tag}>${esc(item.action)}</${tag}>
      ${item.place.trim()?`<p class="sub">${esc(item.place)}</p>`:''}</div>`;
  }).join('');
  const thoughts = notes.length ? `<div class="notes">${entries.length ? '<span class="small">Без плана</span>' : '<h1>Можно оставить как есть.</h1>'}
    ${notes.map(item=>`<p>${esc(item.text)}</p>`).join('')}</div>` : '';
  const controls = saved ? actions(main('return','Вернуться'),button('copy','Скопировать план'))
    : actions(main('finish','Завершить день'),minor(button('edit','Изменить'),button('copy','Скопировать план')));
  show(saved?'view':'review', body+thoughts+controls);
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
  done();
}
function done() {
  show('done', `<h1>На сегодня всё.</h1>${actions(main('rest','Выбрать отдых'),planLink())}`,true);
}
const options = [
  ['Переключиться','Можно прогуляться и оставить рабочие чаты до завтра.'],
  ['Расслабиться','Поставь любимую музыку или прими тёплый душ.'],
  ['Попробовать новое','Попробуй нарисовать что-нибудь одной непрерывной линией.'],
  ['Решить по настроению','Оставь вечер свободным. Можно ничего не планировать.']
];
function rest() {
  show('rest', `<h1>Как хочется отдохнуть?</h1>
    <div class="options">${options.map(([name],i)=>button('option'+i,name)).join('')}</div>
    ${minor(button('option4','Без подсказок'), button('home','Вернуться'))}`);
}
function end(i) {
  show('end'+i, `<h1>На сегодня всё.</h1>
    ${i===4 ? '' : `<p class="sub">${options[i][1]}</p>`}
    ${actions(button('rest','Другой отдых','next'),minor(planLink(),button('home','К началу')))}`,true);
}
function returnTo(id) {
  if (id==='done') done();
  else if (id.startsWith('end')) end(Number(id.slice(3)));
  else if (id==='input') inputView();
  else home();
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
    `${i.date} ${i.time} — ${i.action}${i.place ? ' ('+i.place+')' : ''}`);
  const notes = record.items.filter(i => i.skip).map(i=>i.text);
  return [...planned,...(notes.length ? ['Без плана',...notes] : [])].join('\n');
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
    const item = data.draft.items[data.draft.index];
    const fields = el.form.elements;
    if (el.name === 'time') {
      const value = timeInput(el.value);
      if (value == null) {
        el.value = item.time;
        notice('Часы от 00 до 23, минуты от 00 до 59.');
        return;
      }
      if (value !== el.value) el.value = value;
    }
    if (el.name === 'time' || el.name === 'date') {
      const date = fields.date.value;
      const time = clockTime(fields.time.value);
      item.date = validDay(date) ? date : '';
      if (item.date && time && !upcoming(item.date,time)) {
        fields.time.value = '';
        notice('Выбери время в будущем.');
      }
      item.time = fields.time.value;
      validateSchedule(fields);
    } else item[el.name] = el.value;
    save();
  }
});
document.addEventListener('focusout', event => {
  const el = event.target;
  if (el.form?.id !== 'answer') return;
  if (el.name === 'date' && el.value && !validDay(el.value)) {
    el.value = '';
    notice('Выбери доступную дату в календаре.');
  }
  if (el.name !== 'time') return;
  const time = clockTime(el.value);
  if (time && time !== el.value) {
    el.value = time;
    data.draft.items[data.draft.index].time = time;
    save();
  }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'answer') return;
  event.preventDefault();
  advance(false);
});
document.addEventListener('click', event => {
  const act = event.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  if (act.startsWith('option')) return end(Number(act.slice(6)));
  const d = data.draft;
  switch (act) {
    case 'about': $('#about').showModal(); break;
    case 'cancel': promptBox.close(); break;
    case 'home': home(); break;
    case 'view': previous=current; review(true); break;
    case 'return': returnTo(previous); break;
    case 'resume': resume(); break;
    case 'fresh':
      if (d) ask('Начать заново?','Текущий черновик будет удалён.','start','Удалить черновик');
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
    case 'rest': rest(); break;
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
