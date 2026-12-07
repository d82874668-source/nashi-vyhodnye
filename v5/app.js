const appThemeOptions=[["light","Светлая"],["dark","Тёмная"],["romantic","Романтичная"],["sunset","Закат"],["mint","Мята"]];
function applyAppTheme(t){if(!appThemeOptions.some(x=>x[0]===t))t="light";document.documentElement.setAttribute("data-theme",t);try{localStorage.setItem("wm_theme",t)}catch(e){}const f=document.getElementById("wishmapFrame");try{if(f?.contentDocument?.documentElement)f.contentDocument.documentElement.setAttribute("data-theme",t)}catch(e){}document.querySelectorAll("[data-app-theme]").forEach(b=>{b.classList.toggle("active",b.dataset.appTheme===t);b.setAttribute("aria-pressed",String(b.dataset.appTheme===t))});const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=({light:"#f3f2ec",dark:"#302b3e",romantic:"#ffd3e4",sunset:"#ffe2d0",mint:"#d9f5ea"})[t];if(window.Telegram?.WebApp){try{Telegram.WebApp.setHeaderColor?.(({light:"#f3f2ec",dark:"#302b3e",romantic:"#ffd3e4",sunset:"#ffe2d0",mint:"#d9f5ea"})[t]);Telegram.WebApp.setBackgroundColor?.(({light:"#f3f2ec",dark:"#302b3e",romantic:"#ffd3e4",sunset:"#ffe2d0",mint:"#d9f5ea"})[t])}catch(e){}}}
try{applyAppTheme(localStorage.getItem("wm_theme")||"light")}catch(e){applyAppTheme("light")}
window.addEventListener("storage",e=>{if(e.key==="wm_theme"&&e.newValue)applyAppTheme(e.newValue)});
document.addEventListener("click",e=>{const toggle=e.target.closest("#themeToggle"),choice=e.target.closest("[data-app-theme]"),menu=document.getElementById("themeMenu");if(toggle){const open=menu.hidden;menu.hidden=!open;toggle.setAttribute("aria-expanded",String(open));return}if(choice){applyAppTheme(choice.dataset.appTheme);if(menu)menu.hidden=true;document.getElementById("themeToggle")?.setAttribute("aria-expanded","false");toast("Тема оформления изменена");return}if(menu&&!e.target.closest("#themeSwitcher")){menu.hidden=true;document.getElementById("themeToggle")?.setAttribute("aria-expanded","false")}});document.addEventListener("keydown",e=>{if(e.key==="Escape"){const modal=document.getElementById("modal");if(modal&&!modal.hidden)closeModal();const m=document.getElementById("themeMenu");if(m)m.hidden=true;document.getElementById("themeToggle")?.setAttribute("aria-expanded","false");return}if(e.key==="Tab"){const modal=document.getElementById("modal");if(!modal||modal.hidden)return;const dialog=modal.querySelector(".modal-card");if(!dialog)return;const items=[...dialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>(el.offsetWidth||el.offsetHeight||el.getClientRects().length)&&getComputedStyle(el).visibility!=="hidden");if(!items.length){e.preventDefault();dialog.focus();return}const first=items[0],last=items[items.length-1],inside=dialog.contains(document.activeElement);if(!inside){e.preventDefault();(e.shiftKey?last:first).focus()}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
const $=s=>document.querySelector(s);
const state={recapMonth:new Date(new Date().getFullYear(),new Date().getMonth(),1),recapYear:new Date().getFullYear(),month:new Date(),selected:new Date(),calendar:[],me:null,pair:null,plans:[],weather:null,category:'all',isAdmin:false,adminConfig:null,wishItems:[],wishTab:'wish',presence:[],presenceOpen:false,notes:[],assistantMessages:[],initData:window.Telegram?.WebApp?.initData||''};
const cycleStart=()=>state.pair?.start_date||'2026-12-09';
const wishFrame=document.getElementById('wishmapFrame');if(wishFrame)wishFrame.addEventListener('load',()=>applyAppTheme(document.documentElement.getAttribute('data-theme')||'light'));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>new Date(s+'T12:00:00');
const sameDay=(a,b)=>iso(a)===iso(b);
const today=()=>new Date();
const api=async(path,opts={})=>{const h={'Content-Type':'application/json','X-Init-Data':state.initData,...(opts.headers||{})};let r;try{r=await fetch('/api'+path,{...opts,headers:h})}catch(error){if(error?.name==='AbortError')throw error;throw Error('Не удалось связаться с сервером. Проверьте интернет и попробуйте ещё раз.')}const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.detail||(r.status>=500?'Сервис временно недоступен. Попробуйте чуть позже.':'Не удалось выполнить запрос'));return data};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function openMapChooser(p){
 if(!p)return;
 const q=[p.name,p.address].filter(Boolean).join(', ');
 const lat=Number(p.lat),lon=Number(p.lon),hasCoords=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
 const encoded=encodeURIComponent(q||'место');
 const yandex=hasCoords?'https://yandex.ru/maps/?ll='+encodeURIComponent(lon+','+lat)+'&z=16&pt='+encodeURIComponent(lon+','+lat):'https://yandex.ru/maps/?text='+encoded;
 const twoGis='https://2gis.ru/search/'+encoded;
 const google='https://www.google.com/maps/search/?api=1&query='+(hasCoords?encodeURIComponent(lat+','+lon):encoded);
 const apple='https://maps.apple.com/?q='+encoded+(hasCoords?'&ll='+encodeURIComponent(lat+','+lon):'');
 const osm=hasCoords?'https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=16/'+lat+'/'+lon:'https://www.openstreetmap.org/search?query='+encoded;
 overlay('<div class="map-chooser"><div class="eyebrow">ВЫБЕРИТЕ ПРИЛОЖЕНИЕ</div><h2>Открыть на карте</h2><p>'+esc(p.name||'Выбранное место')+'</p><small>'+esc(p.address||'Адрес не указан')+'</small><div class="map-chooser-list"><a href="'+yandex+'" target="_blank" rel="noopener">Яндекс Карты <span>↗</span></a><a href="'+twoGis+'" target="_blank" rel="noopener">2ГИС <span>↗</span></a><a href="'+google+'" target="_blank" rel="noopener">Google Maps <span>↗</span></a><a href="'+apple+'" target="_blank" rel="noopener">Apple Maps <span>↗</span></a><a href="'+osm+'" target="_blank" rel="noopener">OpenStreetMap <span>↗</span></a></div><button type="button" class="quiet-btn" id="copyPlaceAddress">Скопировать адрес</button><button type="button" class="quiet-btn" id="closeMapChooser">Закрыть</button></div>');
 $('#closeMapChooser').onclick=closeModal;
 $('#copyPlaceAddress').onclick=async()=>{const value=p.address||q||p.name||'';try{await navigator.clipboard.writeText(value);toast('Адрес скопирован')}catch(e){const t=document.createElement('textarea');t.value=value;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();toast(ok?'Адрес скопирован':'Не удалось скопировать адрес')}};
}
function toast(t){let n=$('#toast');if(!n){n=document.createElement('div');n.id='toast';n.setAttribute('role','status');n.setAttribute('aria-live','polite');n.setAttribute('aria-atomic','true');document.body.append(n)}n.textContent=t;n.classList.add('show');clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>n.classList.remove('show'),2800)}
let modalReturnFocus=null;
function overlay(html){let o=$('#modal');if(!o){o=document.createElement('div');o.id='modal';o.className='modal-backdrop';document.body.append(o)}if(o.hidden||!o.isConnected)modalReturnFocus=document.activeElement;o.innerHTML='<div class="modal-card" role="dialog" aria-modal="true" aria-label="Диалоговое окно" tabindex="-1">'+html+'</div>';o.hidden=false;o.onclick=e=>{if(e.target===o)closeModal()};const dialog=o.querySelector('.modal-card'),heading=dialog.querySelector('h2');if(heading){heading.id='activeDialogTitle';dialog.setAttribute('aria-labelledby','activeDialogTitle');dialog.removeAttribute('aria-label')}const first=dialog.querySelector('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');(first||dialog).focus()}
function closeModal(){const o=$('#modal');if(!o||o.hidden)return;o.setAttribute('hidden','');const target=modalReturnFocus;modalReturnFocus=null;if(target?.isConnected)target.focus()}
function requireTelegram(){if(!state.initData){overlay('<div class="eyebrow">НАШИ ВЫХОДНЫЕ</div><h2>Откройте приложение в Telegram</h2><p>Чтобы календарь и планы сохранялись у вас обоих, войдите через Telegram.</p><a class="primary-btn link-btn" href="https://t.me/KatushaPlansBot">Открыть бота <span>↗</span></a><button class="quiet-btn" id="closeModal">Закрыть</button>');$('#closeModal').onclick=closeModal;return false}return true}
function setBusy(el,on){if(!el)return;el.disabled=on;el.classList.toggle('loading',on)}
function weatherText(c,isDay=true){
if(c===0)return isDay?'Ясно':'Ясная ночь';
if(c===1)return isDay?'Преимущественно ясно':'Небольшая облачность';
if(c===2)return'Переменная облачность';
if(c===3)return'Пасмурно';
if(c===45||c===48)return'Туман';
if(c===51)return'Слабая морось';if(c===53)return'Морось';if(c===55)return'Сильная морось';
if(c===56||c===57)return'Морось с гололёдом';
if(c===61)return'Небольшой дождь';if(c===63)return'Дождь';if(c===65)return'Сильный дождь';
if(c===66||c===67)return'Ледяной дождь';
if(c===71)return'Небольшой снег';if(c===73)return'Снег';if(c===75)return'Сильный снегопад';if(c===77)return'Снежная крупа';
if(c===80)return'Кратковременный дождь';if(c===81)return'Ливень';if(c===82)return'Сильный ливень';
if(c===85)return'Небольшой снегопад';if(c===86)return'Сильный снегопад';
if(c===95)return'Гроза';if(c===96||c===99)return'Гроза с градом';
return'Облачно'}
function weatherIcon(c,isDay=true){if(c===0||c===1)return isDay?'☀':'☾';if(c===2||c===3)return'☁';if(c===45||c===48)return'≋';if(c>=51&&c<=67)return'☂';if(c>=71&&c<=77||c===85||c===86)return'❄';if(c>=80&&c<=82)return'🌧';if(c>=95)return'ϟ';return'☁'}
function weatherDayLabel(date,index){if(index===0)return'Сегодня';if(index===1)return'Завтра';return parse(date).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'short'})}
function weatherTime(value){return value?String(value).slice(11,16):'—'}
function renderWeather(w){
const c=w.current,d=w.daily,code=Number(c.weather_code??3),day=Boolean(c.is_day);
state.weather=w;
$('#weatherIcon').textContent=weatherIcon(code,day);
$('#weatherTemp').textContent=Math.round(c.temperature_2m)+'°';
$('#weatherCondition').textContent=weatherText(code,day);
$('#weatherFeels').textContent='Ощущается как '+Math.round(c.apparent_temperature??c.temperature_2m)+'°';
$('#weatherHumidity').textContent=Math.round(c.relative_humidity_2m??0)+'%';
$('#weatherWind').textContent=Math.round(c.wind_speed_10m??0)+' км/ч';
$('#weatherGust').textContent='Порывы до '+Math.round(c.wind_gusts_10m??0)+' км/ч';
$('#weatherRain').textContent=(Number(c.precipitation??0)).toFixed(1)+' мм';
$('#weatherRainChance').textContent=(d.precipitation_probability_max?.[0]??0)+'%';
$('#weatherSunrise').textContent=weatherTime(d.sunrise?.[0]);
$('#weatherSunset').textContent=weatherTime(d.sunset?.[0]);
$('#weatherCity').textContent=state.pair?.city||'Ваш город';
$('#weatherWeek').innerHTML=(d.time||[]).map((date,i)=>'<article class="forecast-day"><span class="forecast-date">'+weatherDayLabel(date,i)+'</span><span class="forecast-icon">'+weatherIcon(Number(d.weather_code?.[i]??3),true)+'</span><strong>'+weatherText(Number(d.weather_code?.[i]??3),true)+'</strong><span class="forecast-temp"><b>'+Math.round(d.temperature_2m_max?.[i]??0)+'°</b><i>'+Math.round(d.temperature_2m_min?.[i]??0)+'°</i></span><small>'+(Number(d.precipitation_probability_max?.[i]??0)>0?'Дождь: '+Math.round(d.precipitation_probability_max[i])+'%':'Без дождя')+'</small></article>').join('');
$('#weatherUpdated').textContent='Обновлено: '+weatherTime(c.time);
}

function coords(){return new Promise(resolve=>{if(!navigator.geolocation)return resolve(null);navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude}),()=>resolve(null),{enableHighAccuracy:false,timeout:7000,maximumAge:600000})})}
function onboarding(joinCode){overlay('<span class="eyebrow">НАЧНЁМ С ПРОСТОГО</span><h2>Создайте ваше общее пространство</h2><p>Укажите город и дату начала графика 2/2. Затем отправьте приглашение второй половинке.</p><form id="pairForm" class="modal-form"><label>Город<input id="pairCity" required maxlength="80" placeholder="Например, Баку"></label><label>Первый день графика — начало двух рабочих<input id="pairStart" type="date" required value="'+iso(today())+'"></label><button class="primary-btn" type="submit">Создать пространство <span>↗</span></button></form><button class="quiet-btn" id="locateBtn">Определить моё местоположение</button><p class="fine-print">Геолокация нужна, чтобы показывать погоду и реальные места рядом. Можно добавить её позже.</p>');$('#locateBtn').onclick=async()=>{const c=await coords();if(c){state.coords=c;toast('Местоположение определено')}else toast('Не удалось получить геолокацию — разрешите доступ в браузере')};$('#pairForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{const c=state.coords||null;await api('/pair',{method:'POST',body:JSON.stringify({city:$('#pairCity').value.trim(),start_date:$('#pairStart').value,lat:c?.lat??null,lon:c?.lon??null})});closeModal();await boot()}catch(err){toast(err.message)}finally{setBusy(b,false)}}}
function renderNext(){
 if(!state.pair)return;
 const start=new Date(today().getFullYear(),today().getMonth(),today().getDate());let run=[],best=null;
 for(let i=0;i<120;i++){
  const d=new Date(start);d.setDate(start.getDate()+i);const kind=typeOf(d);
  if(kind==='rest'||kind==='vacation')run.push(new Date(d));
  else{if(run.length>=2){best=run;break}run=[]}
 }
 if(!best&&run.length>=2)best=run;
 const first=best?.[0]||nextOff(),last=best?.[best.length-1]||first;
 const fmt=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
 $('#nextDayTitle').textContent=best?(first.getMonth()===last.getMonth()?fmt(first)+' — '+last.getDate()+' '+last.toLocaleDateString('ru-RU',{month:'long'}):fmt(first)+' — '+fmt(last)):first.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
 $('#nextDayText').textContent=best?'Ближайшее свободное окно: '+best.length+' '+dayWord(best.length)+' подряд. Можно планировать поездку или отдых.':sameDay(first,today())?'Сегодня у вас выходной. Самое время придумать что-нибудь приятное.':'Ближайший свободный день — хороший повод придумать что-нибудь приятное.';
}
function dayWord(n){const m10=n%10,m100=n%100;return m100>=11&&m100<=14?'дней':m10===1?'день':m10>=2&&m10<=4?'дня':'дней'}
function typeOf(d){const day=iso(d),saved=state.calendar.find(x=>x.day===day);if(saved)return saved.status;const anchor=cycleStart(),parts=anchor.split('-').map(Number);if(parts.length!==3||parts.some(Number.isNaN))return 'work';const startUtc=Date.UTC(parts[0],parts[1]-1,parts[2]),dateUtc=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()),diff=Math.round((dateUtc-startUtc)/86400000);return ((diff%4)+4)%4<2?'work':'rest'}
function nextOff(){for(let i=0;i<90;i++){const x=new Date();x.setDate(x.getDate()+i);if(typeOf(x)==='rest'||typeOf(x)==='vacation')return x}return today()}
let calendarRequestId=0;
async function loadCalendar(){const requestId=++calendarRequestId,first=new Date(state.month.getFullYear(),state.month.getMonth(),1),current=new Date(today().getFullYear(),today().getMonth(),today().getDate()),rangeStart=new Date(Math.min(first.getTime(),current.getTime()));try{const result=await api('/calendar?today='+iso(rangeStart)+'&days=400');if(requestId===calendarRequestId)state.calendar=result;return state.calendar}catch(error){if(requestId!==calendarRequestId)return state.calendar;throw error}}
function renderCalendarPlans(){
 const host=$('#calendarDayPlans');if(!host)return;
 const day=iso(state.selected),items=state.plans.filter(p=>p.day===day);
 if(!items.length){host.innerHTML='<div class="calendar-plans-empty"><span>На этот день общих планов пока нет</span><button type="button" class="calendar-add-plan" data-calendar-add>+ Добавить план</button></div>';return}
 host.innerHTML='<div class="calendar-plans-title">Планы на этот день <span>'+items.length+'</span></div>'+items.map(p=>{const votes=p.votes||[],mine=votes.some(x=>String(x)===String(state.me?.tg_id)),confirmed=votes.length>=2;return '<article class="calendar-plan-item"><div><strong>'+esc(p.title)+'</strong><small>'+(confirmed?'Подтверждён вами обоими':votes.length?'Ждёт решения второго':'Ждёт вашего выбора')+'</small></div><button type="button" class="calendar-plan-vote '+(mine?'is-voted':'')+'" data-calendar-vote="'+p.id+'">'+(mine?'Выбрано ✓':'Выбрать')+'</button></article>'}).join('')+'<button type="button" class="calendar-add-plan" data-calendar-add>+ Добавить ещё план</button>';
}
let showAllFreeWindows=false;
function renderFreeWindows(){
 const host=$('#freeWindows');if(!host)return;
 const start=new Date(today().getFullYear(),today().getMonth(),today().getDate()),windows=[];let run=[];
 for(let i=0;i<120;i++){
  const d=new Date(start);d.setDate(start.getDate()+i);const status=typeOf(d);
  if(status==='rest'||status==='vacation')run.push(new Date(d));
  else{if(run.length>=2)windows.push(run);run=[]}
 }
 if(run.length>=2)windows.push(run);
 const visible=showAllFreeWindows?windows:windows.slice(0,6);
 const title='<div class="free-windows-title"><span class="eyebrow">ИДЕИ ДЛЯ ПОЕЗДОК</span><strong>Ближайшие свободные дни</strong><small>Периоды от двух дней подряд без смен · следующие 4 месяца</small></div>';
 if(!windows.length){host.innerHTML=title+'<div class="free-windows-empty">Пока не нашли два свободных дня подряд. Проверьте график или отметьте отпуск — периоды обновятся автоматически.</div>';return}
 host.innerHTML=title+'<div class="free-window-list">'+visible.map(days=>{const first=days[0],last=days[days.length-1],range=first.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' — '+last.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}),count=days.length;return '<article class="free-window-card"><button type="button" class="free-window" data-free-day="'+iso(first)+'"><span><strong>'+range+'</strong><small>'+count+' '+dayWord(count)+' вместе</small></span><i>Открыть →</i></button><button type="button" class="free-window-plan" data-free-plan="'+iso(first)+'" data-free-last="'+iso(last)+'">Составить программу</button></article>'}).join('')+'</div>'+(windows.length>6?'<button type="button" class="free-windows-more" data-free-windows-more>'+(showAllFreeWindows?'Скрыть дополнительные периоды':'Показать все '+windows.length+' периодов')+'</button>':'');
 const more=host.querySelector('[data-free-windows-more]');if(more)more.onclick=()=>{showAllFreeWindows=!showAllFreeWindows;renderFreeWindows()};
}
function renderMultiMonth(){
 const host=$('#multiMonth');if(!host)return;host.innerHTML='';
 const base=new Date(state.month.getFullYear(),state.month.getMonth()+1,1),weekdays=['П','В','С','Ч','П','С','В'];
 const key=document.createElement('div');key.className='mini-calendar-legend';key.setAttribute('aria-label','Обозначения графика');
 key.innerHTML='<span class="mini-key-off"><i></i><b>Вых.</b> — выходной</span><span class="mini-key-work"><i></i><b>См.</b> — смена</span><span class="mini-key-vacation"><i></i><b>Отп.</b> — отпуск</span><span class="mini-key-custom"><i></i><b>Изм.</b> — вручную</span>';host.append(key);
 for(let offset=0;offset<3;offset++){
  const month=new Date(base.getFullYear(),base.getMonth()+offset,1),year=month.getFullYear(),m=month.getMonth(),total=new Date(year,m+1,0).getDate(),pad=(month.getDay()+6)%7;
  const card=document.createElement('section');card.className='mini-month';
  const head=document.createElement('div');head.className='mini-month-title';head.textContent=month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});card.append(head);
  const grid=document.createElement('div');grid.className='mini-month-grid';
  weekdays.forEach(w=>{const el=document.createElement('span');el.className='mini-weekday';el.textContent=w;grid.append(el)});
  for(let p=0;p<pad;p++){const spacer=document.createElement('span');spacer.className='mini-day-spacer';grid.append(spacer)}
  for(let n=1;n<=total;n++){
   const d=new Date(year,m,n),status=typeOf(d),b=document.createElement('button');b.type='button';
   b.className='mini-day '+(status==='rest'?'offday':status==='work'?'workday':status==='vacation'?'vacationday':'customday')+(sameDay(d,today())?' today':'')+(sameDay(d,state.selected)?' selected':'');
   const shortStatus=status==='rest'?'Вых.':status==='work'?'См.':status==='vacation'?'Отп.':'Изм.';
   b.innerHTML='<span class="mini-day-number">'+n+'</span><small>'+shortStatus+'</small>';b.setAttribute('aria-label',d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})+' — '+(status==='rest'?'выходной':status==='work'?'смена':status==='vacation'?'отпуск':'изменён вручную'));
   b.setAttribute('aria-pressed',String(sameDay(d,state.selected)));
   if(sameDay(d,today()))b.setAttribute('aria-current','date');
   b.dataset.overviewDay=iso(d);grid.append(b);
  }
  card.append(grid);host.append(card);
 }
}
function renderCalendar(){
 const y=state.month.getFullYear(),m=state.month.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7,total=new Date(y,m+1,0).getDate();
 $('#monthTitle').textContent=state.month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
 const wrap=$('#calendarDays');wrap.innerHTML='';
 for(let i=0;i<offset;i++){const spacer=document.createElement('span');spacer.className='day-spacer';spacer.setAttribute('aria-hidden','true');wrap.append(spacer)}
 let rests=0,works=0,vacations=0,planned=0;
 for(let n=1;n<=total;n++){
  const d=new Date(y,m,n),t=typeOf(d),day=iso(d),dayPlans=state.plans.filter(p=>p.day===day),b=document.createElement('button');
  if(t==='rest')rests++;else if(t==='work')works++;else if(t==='vacation')vacations++;
  if(dayPlans.length)planned++;
  b.type='button';b.className='day '+(t==='rest'?'offday':t==='work'?'workday':t==='vacation'?'vacationday':'customday')+(dayPlans.length?' has-plan':'')+(sameDay(d,state.selected)?' selected':'')+(sameDay(d,today())?' today':'');
  b.setAttribute('aria-label',d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})+', '+(t==='rest'?'выходной':t==='work'?'рабочая смена':t==='vacation'?'отпуск':'изменён')+(dayPlans.length?', планов: '+dayPlans.length:''));
  b.setAttribute('aria-pressed',String(sameDay(d,state.selected)));
  if(sameDay(d,today()))b.setAttribute('aria-current','date');
  b.tabIndex=sameDay(d,state.selected)?0:-1;b.dataset.calendarDay=day;
  b.innerHTML='<span class="day-number">'+n+'</span><small>'+(t==='rest'?'Вых.':t==='work'?'См.':t==='vacation'?'Отп.':'Изм.')+'</small>';
  b.onclick=()=>{state.selected=d;renderCalendar()};wrap.append(b)
 }
 const summary=$('#calendarSummary');if(summary)summary.innerHTML='<span><b>'+rests+'</b> выходных</span><i></i><span><b>'+works+'</b> смен</span>'+(vacations?'<i></i><span><b>'+vacations+'</b> отпуск</span>':'')+(planned?'<i></i><span><b>'+planned+'</b> дней с планами</span>':'');
 const t=typeOf(state.selected),saved=state.calendar.find(x=>x.day===iso(state.selected));
 const labels={rest:'выходной',work:'рабочая смена',vacation:'отпуск'};
 $('#selectedDay').textContent=state.selected.toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'long'})+' · '+(labels[t]||'по графику');
 $('#selectedDayActions').innerHTML=[['work','Смена'],['rest','Выходной'],['vacation','Отпуск'],['reset','По циклу']].map(([kind,label])=>'<button type="button" class="calendar-action '+((kind==='reset'?!saved:t===kind)?'active':'')+'" data-calendar-kind="'+kind+'" '+((kind==='reset'&&!saved)?'disabled':'')+'>'+label+'</button>').join('');
 $('#todayMonth')?.classList.toggle('is-current-month',y===today().getFullYear()&&m===today().getMonth());
 renderCalendarPlans();
 renderMultiMonth();
 renderFreeWindows();
}
async function changeMonth(delta){state.month.setMonth(state.month.getMonth()+delta);try{await loadCalendar();renderCalendar()}catch(e){toast(e.message)}}
$('#calendarDays').addEventListener('keydown',async e=>{const dayButton=e.target.closest('[data-calendar-day]');if(!dayButton)return;const key=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(key))return;e.preventDefault();const current=parse(dayButton.dataset.calendarDay),next=new Date(current);if(key==='ArrowLeft')next.setDate(next.getDate()-1);else if(key==='ArrowRight')next.setDate(next.getDate()+1);else if(key==='ArrowUp')next.setDate(next.getDate()-7);else if(key==='ArrowDown')next.setDate(next.getDate()+7);else if(key==='Home')next.setDate(next.getDate()-((next.getDay()+6)%7));else if(key==='End')next.setDate(next.getDate()+(6-(next.getDay()+6)%7));else{const wanted=next.getDate();next.setDate(1);next.setMonth(next.getMonth()+(key==='PageUp'?-1:1));next.setDate(Math.min(wanted,new Date(next.getFullYear(),next.getMonth()+1,0).getDate()))}const monthChanged=state.month.getFullYear()!==next.getFullYear()||state.month.getMonth()!==next.getMonth();state.selected=next;state.month=new Date(next.getFullYear(),next.getMonth(),1);if(monthChanged){try{await loadCalendar()}catch(err){toast(err.message)}}renderCalendar();$('#calendarDays [data-calendar-day="'+iso(next)+'"]')?.focus()});
$('#prevMonth').onclick=()=>changeMonth(-1);$('#nextMonth').onclick=()=>changeMonth(1);
async function selectCalendarDate(date,{scroll=false}={}){const monthChanged=state.month.getFullYear()!==date.getFullYear()||state.month.getMonth()!==date.getMonth();state.selected=new Date(date.getFullYear(),date.getMonth(),date.getDate());state.month=new Date(date.getFullYear(),date.getMonth(),1);if(monthChanged){try{await loadCalendar()}catch(err){toast(err.message)}}renderCalendar();if(scroll)$('#calendar-panel')?.scrollIntoView({behavior:'smooth',block:'start'})}
$('#multiMonth').addEventListener('click',async e=>{const b=e.target.closest('[data-overview-day]');if(!b)return;await selectCalendarDate(parse(b.dataset.overviewDay))});
$('#freeWindows').addEventListener('click',async e=>{
 const plan=e.target.closest('[data-free-plan]');
 if(plan){openTripProgramForm(plan.dataset.freePlan,plan.dataset.freeLast);return}
 const open=e.target.closest('[data-free-day]');if(!open)return;await selectCalendarDate(parse(open.dataset.freeDay),{scroll:true})
});$('#todayMonth').onclick=async()=>{await selectCalendarDate(today())};
$('#calendarDayPlans').addEventListener('click',async e=>{
 const add=e.target.closest('[data-calendar-add]');if(add){openPlanForm('',iso(state.selected));return}
 const vote=e.target.closest('[data-calendar-vote]');if(!vote)return;setBusy(vote,true);
 try{const result=await api('/plans/'+vote.dataset.calendarVote+'/vote',{method:'POST'});await loadPlans();toast(result.selected?(result.votes>=2?'Вы оба выбрали этот план':'Ваш выбор сохранён'):'Вы отменили свой выбор')}catch(err){toast(err.message)}finally{setBusy(vote,false)}
});
$('#selectedDayActions').addEventListener('click',async e=>{
 const button=e.target.closest('[data-calendar-kind]');if(!button||button.disabled)return;
 if(!requireTelegram())return;
 const kind=button.dataset.calendarKind,day=iso(state.selected);
 setBusy(button,true);
 try{
  await api('/calendar/override',{method:'POST',body:JSON.stringify({day,kind})});
  await loadCalendar();renderCalendar();renderNext();
  toast(kind==='reset'?'Исходный график восстановлен':'Общий график обновлён');
 }catch(err){toast(err.message)}finally{setBusy(button,false)}
});
let weatherRequest=null;async function loadWeather(){if(weatherRequest)return weatherRequest;const btn=$('#refreshWeather'),panel=$('.weather-current');if(btn){btn.classList.add('spinning');btn.disabled=true}panel?.setAttribute('aria-busy','true');weatherRequest=(async()=>{try{const w=await api('/weather');renderWeather(w)}catch(e){$('#weatherCondition').textContent='Погода временно недоступна';$('#weatherUpdated').textContent='Проверьте местоположение и попробуйте ещё раз'}finally{panel?.setAttribute('aria-busy','false');if(btn){btn.classList.remove('spinning');btn.disabled=false}weatherRequest=null}})();return weatherRequest}
$('#refreshWeather').onclick=()=>loadWeather();
let weatherRefreshTimer=null;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.pair)loadWeather()});if(!weatherRefreshTimer)weatherRefreshTimer=setInterval(()=>{if(!document.hidden&&state.pair)loadWeather()},30*60*1000);
async function makePlan(){
 if(!requireTelegram())return;
 const btn=$('#makePlan'),controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),32000);
 setBusy(btn,true);
 $('#planResult').hidden=false;
 $('#planResult').textContent='Подбираем идеи с учётом погоды и мест рядом…';
 try{
  const result=await api('/ai',{method:'POST',signal:controller.signal,body:JSON.stringify({mode:'weekend',budget:$('#budget').value,mood:$('#mood').value,today:iso(today())})});
  const categoryLabels={pc_club:'Компьютерный клуб',spa:'SPA',water_park:'Аквапарк',arcade:'Игровой зал',bathhouse:'Баня и хамам',ice_rink:'Каток',quad_bikes:'Квадроциклы',zoo:'Зоопарк',aquarium:'Океанариум',ski_slope:'Горнолыжная трасса',ski_resort:'Горнолыжный курорт',horse_riding:'Конные прогулки',climbing:'Скалодром',ropes_course:'Верёвочный парк',trampoline_park:'Батутный центр',escape_room:'Квест',laser_tag:'Лазертаг',adventure_park:'Парк приключений',theme_park:'Парк аттракционов',museum:'Музей',indoor_playground:'Игровой центр',spa_center:'SPA-центр',sauna:'Сауна',bathhouse:'Баня и хамам',massage:'Массаж',bar:'Бар',pub:'Паб',nightclub:'Ночной клуб',wine_bar:'Винный бар',hookah_lounge:'Кальянная',brewery:'Пивоварня',restaurant:'Ресторан',cafe:'Кафе',park:'Парк',cinema:'Кинотеатр',bowling:'Боулинг',billiards:'Бильярд',karting:'Картинг'};
  const plan=Array.isArray(result.plan)?result.plan:[];
  const planned=plan.flatMap(day=>Array.isArray(day.items)?day.items:[]);
  const places=planned.length?planned:(result.places||[]).slice(0,6);
  const summary=planned.length?String(result.text||'').split(/\r?\n/)[0]:String(result.text||'');
  const dayTitle=value=>{const d=parse(value);return d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});};
  const card=(p,i)=>'<article class="suggested-place plan-place">'+(typeof p.image_url==='string'&&(p.image_url.startsWith('https://')||p.image_url.startsWith('http://'))?'<img class="plan-place-image" src="'+esc(p.image_url)+'" alt="" loading="lazy">':'')+'<div class="suggested-place-main"><span class="plan-item-time">'+esc(p.time||'Идея')+'</span><strong>'+esc(p.name||p.place||'Место')+'</strong><span class="place-category">'+esc(categoryLabels[p.category]||p.category||'Место для отдыха')+'</span>'+(p.reason?'<p class="plan-item-reason">'+esc(p.reason)+'</p>':'')+'<small>'+esc(p.address||'Адрес не указан')+'</small>'+(p.hours&&p.hours!=='Нет данных'?'<small>Часы работы: '+esc(p.hours)+'</small>':'')+(p.fee?'<small>Стоимость: '+esc(p.fee)+'</small>':'<small>Стоимость: нет подтверждённых данных</small>')+(p.website&&/^https?:\\/\\//i.test(p.website)?'<small><a href="'+esc(p.website)+'" target="_blank" rel="noopener noreferrer">Официальный сайт ↗</a></small>':'')+(p.live_check==='matched'?'<small>Сведения сверены с OpenStreetMap · '+esc(new Date(p.live_checked_at).toLocaleDateString('ru-RU'))+'</small>':(p.source==='Каталог Катюши'?'<small>Свежая проверка не подтвердила данные — лучше уточнить перед поездкой</small>':''))+(p.is_approx?'<small>Координаты приблизительные</small>':(p.source==='Каталог Катюши'&&p.verification_status&&p.verification_status!=='verified'?'<small>Данные места требуют уточнения</small>':''))+(p.distanceFromPreviousKm!==null&&p.distanceFromPreviousKm!==undefined&&Number.isFinite(Number(p.distanceFromPreviousKm))?'<small class="plan-distance">≈ '+String(p.distanceFromPreviousKm).replace('.',',')+' км по прямой до этой точки</small>':'')+'</div><div class="suggested-place-actions"><button type="button" class="map-chooser-btn" data-map="'+i+'">На карте ↗</button><button type="button" class="place-propose-btn" data-place="'+i+'">Предложить вдвоём</button></div></article>';
  const planHtml=planned.length?plan.map((day,dayIndex)=>'<section class="plan-day-block"><div class="plan-day-heading"><div><span class="eyebrow">ВАШ СЦЕНАРИЙ</span><h3 class="plan-day-title">'+esc(dayTitle(day.date))+'</h3><small>'+((day.items||[]).length)+' '+((day.items||[]).length===1?'остановка':(day.items||[]).length<5?'остановки':'остановок')+'</small></div><div class="plan-day-actions"><button type="button" class="map-chooser-btn" data-day-route="'+dayIndex+'">Маршрут ↗</button><button type="button" class="place-propose-btn" data-save-day="'+dayIndex+'">♡ Сохранить день</button></div></div><div class="suggested-places">'+(day.items||[]).map((p,i)=>card(p,places.indexOf(p))).join('')+'</div></section>').join(''):'';
  $('#planResult').innerHTML='<b>Идеи для вас двоих</b>'+(summary?'<p>'+esc(summary).replace(/\n/g,'<br>')+'</p>':'')+(result.dates?.length?'<p class="plan-weather-note">Свободные даты: '+esc(result.dates.map(dayTitle).join(' и '))+'. '+(result.forecastAvailable?'Прогноз на эти даты учтён.':'Точный прогноз на эти даты пока недоступен — уличные активности не считаем проверенными.')+'</p>':'')+(planned.length?planHtml:(places.length?'<div class="suggested-places">'+places.map((p,i)=>card(p,i)).join('')+'</div>':'<small class="plan-empty">Пока не нашлось мест с подтверждёнными данными. Попробуйте обновить подборку позже.</small>'));
  $('#planResult').querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>{const p=places[Number(b.dataset.map)];if(p)openMapChooser({...p,name:p.name||p.place})});
  $('#planResult').querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{const p=places[Number(b.dataset.place)];if(!p)return;openPlanForm(p.name||p.place,iso(nextOff()),'Место: '+(p.name||p.place)+'\\nКатегория: '+(p.category||'не указана')+'\\nАдрес: '+(p.address||'не указан')+'\\nКарта: '+(p.map||''))});
  $('#planResult').querySelectorAll('[data-day-route]').forEach(b=>b.onclick=()=>{const day=plan[Number(b.dataset.dayRoute)];if(!day?.items?.length)return;const stops=day.items.map(p=>({name:p.name||p.place,address:p.address,lat:p.lat,lon:p.lon}));const point=p=>Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lon))?Number(p.lat)+','+Number(p.lon):[p.name,p.address].filter(Boolean).join(', ');const origin=point(stops[0]),destination=point(stops[stops.length-1]),waypoints=stops.slice(1,-1).map(point);const url='https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(origin)+'&destination='+encodeURIComponent(destination)+(waypoints.length?'&waypoints='+encodeURIComponent(waypoints.join('|')):'')+'&travelmode=driving';window.open(url,'_blank','noopener')});
  $('#planResult').querySelectorAll('[data-save-day]').forEach(b=>b.onclick=async()=>{const day=plan[Number(b.dataset.saveDay)];if(!day?.items?.length)return;const note=day.items.map(p=>[p.time,p.name||p.place,p.reason,p.address?'Адрес: '+p.address:'',p.map?'Карта: '+p.map:''].filter(Boolean).join(' — ')).join('\\n').slice(0,1000);setBusy(b,true);try{await api('/plans',{method:'POST',body:JSON.stringify({day:day.date,title:'Наш день · '+dayTitle(day.date),note})});await loadPlans();b.textContent='✓ День сохранён';b.disabled=true;toast('Весь сценарий добавлен в общие планы')}catch(err){toast(err.message)}finally{if(b.isConnected&&!b.disabled)setBusy(b,false)}});
  if(planned.length){const refresh=document.createElement('button');refresh.type='button';refresh.className='outline-btn plan-refresh-btn';refresh.textContent='↻ Составить другой вариант';refresh.onclick=()=>makePlan();$('#planResult').append(refresh)}
 }catch(e){
  $('#planResult').textContent=e?.name==='AbortError'?'Подбор занял больше 32 секунд. Попробуйте ещё раз — теперь запрос не будет бесконечно висеть.':(e.message||'Не удалось подобрать идеи. Попробуйте ещё раз.');
 }finally{
  clearTimeout(timer);
  setBusy(btn,false);
 }
}
$('#makePlan').onclick=makePlan;

function renderAssistantMessages(){
 const host=$('#assistantMessages');if(!host)return;
 host.innerHTML=state.assistantMessages.length?state.assistantMessages.map(message=>'<article class="assistant-message '+(message.role==='assistant'?'assistant':'user')+'"><small>'+esc(message.author||(message.role==='assistant'?'Катюша':'Вы'))+'</small><p>'+esc(message.content).replace(/\\n/g,'<br>')+'</p></article>').join(''):'<div class="assistant-empty">Здесь можно обсудить идею свидания, выбрать занятие, спросить о погоде или сохранить новое предпочтение.</div>';
 host.scrollTop=host.scrollHeight;
}
async function loadAssistantHistory(){
 try{const result=await api('/assistant/history');state.assistantMessages=Array.isArray(result.messages)?result.messages:[];renderAssistantMessages()}
 catch(error){console.warn('Assistant history unavailable',error)}
}
async function sendAssistantQuestion(question){
 if(!requireTelegram())return;
 const value=String(question||'').trim();if(!value)return;
 const form=$('#assistantForm'),button=form?.querySelector('button[type="submit"]'),input=$('#assistantQuestion');
 if(!button||button.disabled)return;
 setBusy(button,true);input.disabled=true;
 const host=$('#assistantMessages');
 if(host){const pending=document.createElement('article');pending.className='assistant-message assistant assistant-pending';pending.innerHTML='<small>Катюша</small><p>Думаю над ответом…</p>';host.append(pending);host.scrollTop=host.scrollHeight}
 try{await api('/assistant',{method:'POST',body:JSON.stringify({message:value})});input.value='';await loadAssistantHistory()}
 catch(error){toast(error.message||'Не удалось отправить сообщение');await loadAssistantHistory()}
 finally{input.disabled=false;setBusy(button,false);input.focus()}
}

function renderRecipeAnswer(host,value){
 host.replaceChildren();
 const text=String(value||''),urlPattern=/https?:\/\/[^\s<>"']+/g;
 let cursor=0,match;
 while((match=urlPattern.exec(text))){
  if(match.index>cursor)host.append(document.createTextNode(text.slice(cursor,match.index)));
  const raw=match[0].replace(/[),.!?]+$/,'');
  const trailing=match[0].slice(raw.length);
  try{
   const url=new URL(raw);
   if(url.protocol==='https:'||url.protocol==='http:'){
    const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=/youtube\.com/.test(url.hostname)?'Открыть видео на YouTube':'Посмотреть фото блюда';host.append(link);
   }else host.append(document.createTextNode(raw));
  }catch{host.append(document.createTextNode(raw))}
  if(trailing)host.append(document.createTextNode(trailing));
  cursor=match.index+match[0].length;
 }
 if(cursor<text.length)host.append(document.createTextNode(text.slice(cursor)));
 const html=host.innerHTML.replace(/\n/g,'<br>');
 host.innerHTML=html;
}
$('#recipeForm')?.addEventListener('submit',async event=>{
 event.preventDefault();
 if(!requireTelegram())return;
 const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),input=$('#recipeIngredients'),result=$('#recipeResult');
 const ingredients=String(input?.value||'').trim();
 if(!ingredients)return;
 setBusy(button,true);input.disabled=true;result.hidden=false;result.textContent='Подбираю рецепт только из этих продуктов…';
 try{
  const response=await api('/assistant',{method:'POST',body:JSON.stringify({message:'Подбери рецепт строго из этих продуктов, не добавляй никаких других ингредиентов: '+ingredients})});
  renderRecipeAnswer(result,response.answer||'Не удалось получить рецепт. Попробуйте ещё раз.');
  await loadAssistantHistory();
 }catch(error){result.textContent=error.message||'Не удалось подобрать рецепт. Попробуйте ещё раз.'}
 finally{input.disabled=false;setBusy(button,false)}
});

$('#assistantForm')?.addEventListener('submit',event=>{event.preventDefault();sendAssistantQuestion($('#assistantQuestion').value)});
$('#assistantQuestion')?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();$('#assistantForm')?.requestSubmit()}});
$('#assistantPrompts')?.addEventListener('click',event=>{const button=event.target.closest('[data-assistant-prompt]');if(!button)return;const input=$('#assistantQuestion');input.value=button.dataset.assistantPrompt||'';sendAssistantQuestion(input.value)});

function openTripProgramForm(startDay,endDay){
 if(!requireTelegram())return;
 const start=parse(startDay),end=parse(endDay),days=[];
 for(let d=new Date(start);d<=end&&days.length<14;d.setDate(d.getDate()+1))days.push(iso(d));
 const row=(day='')=>'<div class="trip-program-row"><label>Дата<input type="date" class="trip-program-date" required min="'+startDay+'" max="'+endDay+'" value="'+day+'"></label><label>Идея на этот день<input type="text" class="trip-program-title" required maxlength="120" placeholder="Например, прогулка у моря"></label><button type="button" class="trip-program-remove" aria-label="Убрать день">×</button></div>';
 overlay('<span class="eyebrow">СОВМЕСТНАЯ ПОЕЗДКА</span><h2>Программа на свободные дни</h2><p class="modal-hint">Добавьте идеи на разные даты. Каждый пункт станет отдельным общим планом — вы оба сможете его выбрать или обсудить.</p><form id="tripProgramForm" class="modal-form"><div id="tripProgramRows">'+row(days[0]||startDay)+'</div><button type="button" class="outline-btn" id="tripProgramAdd">+ Добавить день</button><label>Общие детали<textarea id="tripProgramNote" maxlength="1000" rows="2" placeholder="Город, бюджет, пожелания…"></textarea></label><button class="primary-btn" type="submit">Создать программу <span>↗</span></button></form><button class="quiet-btn" id="cancelPlan">Отмена</button>');
 $('#cancelPlan').onclick=closeModal;
 $('#tripProgramAdd').onclick=()=>{if($('#tripProgramRows').children.length>=14){toast('Можно добавить до 14 пунктов');return}$('#tripProgramRows').insertAdjacentHTML('beforeend',row(days[Math.min($('#tripProgramRows').children.length,days.length-1)]||startDay))};
 $('#tripProgramRows').onclick=e=>{const b=e.target.closest('.trip-program-remove');if(b&&$('#tripProgramRows').children.length>1)b.closest('.trip-program-row').remove()};
 $('#tripProgramForm').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,button=e.submitter,rows=[...form.querySelectorAll('.trip-program-row')].map(el=>({day:el.querySelector('.trip-program-date').value,title:el.querySelector('.trip-program-title').value.trim()})).filter(x=>x.title);if(!rows.length){toast('Добавьте хотя бы одну идею');return}const unique=new Set(rows.map(x=>x.day));if(unique.size!==rows.length){toast('Выберите разные даты для каждого пункта');return}if(rows.some(x=>x.day<startDay||x.day>endDay)){toast('Дата должна быть внутри свободного периода');return}setBusy(button,true);let created=0;try{const note=$('#tripProgramNote').value.trim();for(const item of rows){await api('/plans',{method:'POST',body:JSON.stringify({title:item.title,day:item.day,note})});created++}closeModal();await loadPlans();toast('Создано планов: '+created+' — они доступны вам обоим')}catch(err){if(created){closeModal();try{await loadPlans()}catch(syncError){console.warn('Plans refresh failed after partial creation',syncError)}toast('Создано '+created+' из '+rows.length+' планов. Остальные не добавлены: '+err.message)}else toast('Не удалось создать планы: '+err.message)}finally{if(button.isConnected)setBusy(button,false)}};
}
function openPlanForm(title='',day=iso(nextOff()),note='',planId=null){if(!requireTelegram())return;const editing=planId!==null;overlay('<span class="eyebrow">ОБЩИЕ ПЛАНЫ</span><h2>'+(editing?'Редактировать план':'Предложить идею')+'</h2><form id="newPlanForm" class="modal-form"><label>Что хотите сделать<input id="newPlanTitle" required maxlength="120" value="'+esc(title)+'" placeholder="Например, вечер в кино"></label><label>Когда<input id="newPlanDay" type="date" required value="'+day+'"></label><label>Детали<textarea id="newPlanNote" maxlength="1000" rows="3" placeholder="Время, пожелания, детали…">'+esc(note)+'</textarea></label><button class="primary-btn" type="submit">'+(editing?'Сохранить изменения':'Отправить предложение')+' <span>↗</span></button></form><button class="quiet-btn" id="cancelPlan">Отмена</button>');$('#cancelPlan').onclick=closeModal;$('#newPlanForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{await api(editing?'/plans/'+planId:'/plans',{method:editing?'PUT':'POST',body:JSON.stringify({title:$('#newPlanTitle').value,day:$('#newPlanDay').value,note:$('#newPlanNote').value})});closeModal();await loadPlans();toast(editing?'План обновлён у вас обоих':'Предложение появилось у вас обоих')}catch(err){toast(err.message)}finally{setBusy(b,false)}}}
function localDateTimeValue(date=new Date()){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute}
function formatNoteDate(ts){return new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Baku',weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(Number(ts)*1000))}
function noteDateTimeValue(ts){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(Number(ts)*1000)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute}
let notesRequestId=0;
async function loadNotes(){
 const requestId=++notesRequestId,result=await api('/notes');if(requestId!==notesRequestId)return state.notes;state.notes=result;
 const list=$('#notesList');if(!list)return;
 list.innerHTML=state.notes.length?state.notes.map(n=>'<article class="note-item '+(n.completed?'is-complete':'')+'"><label class="note-check"><input type="checkbox" data-note-complete="'+n.id+'" aria-label="'+(n.completed?'Вернуть в активные: ':'Отметить выполненным: ')+esc(n.title)+'" '+(n.completed?'checked':'')+'><span></span></label><div class="note-copy"><strong>'+esc(n.title)+'</strong><small>'+esc(formatNoteDate(n.due_at))+(n.sent_at?' · Уведомление отправлено':' · Напоминание запланировано')+'</small></div><div class="note-actions"><button type="button" class="note-edit" data-note-edit="'+n.id+'" aria-label="Редактировать заметку">Изменить</button><button type="button" class="note-delete" data-note-delete="'+n.id+'" aria-label="Удалить заметку">×</button></div></article>').join(''):'<div class="empty-state">Пока нет заметок. Добавьте первое напоминание для вас двоих.</div>';
 list.querySelectorAll('[data-note-complete]').forEach(el=>el.onchange=async()=>{const next=el.checked;setBusy(el,true);try{await api('/notes/'+el.dataset.noteComplete,{method:'PUT',body:JSON.stringify({completed:next})});await loadNotes()}catch(e){el.checked=!next;toast(e.message)}finally{if(el.isConnected)setBusy(el,false)}});
 list.querySelectorAll('[data-note-edit]').forEach(el=>el.onclick=()=>{const n=state.notes.find(x=>String(x.id)===String(el.dataset.noteEdit));if(n)openNoteForm(n)});
 list.querySelectorAll('[data-note-delete]').forEach(el=>el.onclick=async()=>{if(!confirm('Удалить это напоминание у вас обоих?'))return;setBusy(el,true);try{await api('/notes/'+el.dataset.noteDelete,{method:'DELETE'});await loadNotes();toast('Заметка удалена')}catch(e){toast(e.message)}finally{if(el.isConnected)setBusy(el,false)}});
}
function openNoteForm(note=null){
 if(!requireTelegram())return;
 const editing=!!note,d=new Date(Date.now()+60*60*1000);d.setSeconds(0,0);
 const value=editing?noteDateTimeValue(note.due_at):localDateTimeValue(d);
 overlay('<span class="eyebrow">ОБЩИЕ НАПОМИНАНИЯ</span><h2>'+(editing?'Изменить заметку':'Новая заметка')+'</h2><form id="noteForm" class="modal-form"><label>Что нужно сделать<input id="noteTitle" required maxlength="160" placeholder="Например, приготовить ужин" value="'+(editing?esc(note.title):'')+'"></label><label>Дата и время<input id="noteDue" type="datetime-local" required min="'+localDateTimeValue()+'" value="'+value+'"></label><small class="admin-help">В назначенное время бот напишет вам обоим в личные сообщения.</small><button class="primary-btn" type="submit">'+(editing?'Сохранить изменения':'Сохранить напоминание')+' <span>↗</span></button></form><button class="quiet-btn" id="cancelNote">Отмена</button>');
 $('#cancelNote').onclick=closeModal;
 $('#noteForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{await api(editing?'/notes/'+note.id:'/notes',{method:editing?'PUT':'POST',body:JSON.stringify({title:$('#noteTitle').value,due_local:$('#noteDue').value})});closeModal();await loadNotes();toast(editing?'Напоминание обновлено у вас обоих':'Напоминание добавлено для вас двоих')}catch(err){toast(err.message)}finally{setBusy(b,false)}};
}
$('#addNote').onclick=()=>openNoteForm();

let plansRequestId=0;
async function loadPlans(){const requestId=++plansRequestId,result=await api('/plans');if(requestId!==plansRequestId)return state.plans;state.plans=result;renderAchievements();renderVisited();let sec=$('#sharedPlans');if(!sec){sec=document.createElement('section');sec.id='sharedPlans';sec.className='section shared-plans';$('#planner').after(sec)}const members=state.pair?.members||[];const mate=members.find(x=>String(x.tg_id)!==String(state.me?.tg_id));const mineName=state.me?.name||'Вы';const mateName=mate?.name||'Вторая половинка';sec.innerHTML='<div class="section-head"><div><span class="eyebrow">ВАШИ ДОГОВОРЁННОСТИ</span><h2>Планы на двоих</h2><p>Каждый отмечает понравившиеся варианты. Когда выбрали оба — план подтверждён.</p></div></div><button class="outline-btn" id="addPlan">+ Новый план</button><div class="plan-list">'+(state.plans.length?state.plans.map(p=>{const votes=p.votes||[],mine=votes.some(x=>String(x)===String(state.me.tg_id)),mateVoted=mate&&votes.some(x=>String(x)===String(mate.tg_id)),confirmed=votes.length>=2;return '<article class="shared-plan"><div class="shared-plan-copy"><span class="eyebrow">'+esc(parse(p.day).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}))+'</span><strong>'+esc(p.title)+'</strong><small>'+esc(p.note||'Без дополнительных деталей')+'</small><div class="plan-voters"><span class="'+(mine?'voted':'')+'">'+(mine?'✓ ':'○ ')+esc(mineName)+'</span><span class="'+(mateVoted?'voted':'')+'">'+(mateVoted?'✓ ':'○ ')+esc(mateName)+'</span></div><small class="plan-status '+(confirmed?'confirmed':'')+'">'+(confirmed?'Выбрали оба — план подтверждён':votes.length?'Ждёт решения второго':'Пока никто не выбрал')+'</small></div><div class="plan-actions"><button type="button" class="plan-edit-btn" data-plan-edit="'+p.id+'">Редактировать</button><button type="button" class="plan-delete-btn" data-plan-delete="'+p.id+'">Удалить</button><button class="vote-btn '+(mine?'is-voted':'')+'" data-vote="'+p.id+'">'+(mine?'Отменить выбор':'Выбрать план')+'</button></div></article>'}).join(''):'<div class="empty-state">Пока нет общих планов. Добавьте первую идею — она появится у вас обоих.</div>')+'</div>';$('#addPlan').onclick=()=>openPlanForm();sec.querySelectorAll('[data-plan-edit]').forEach(b=>b.onclick=()=>{const p=state.plans.find(x=>String(x.id)===String(b.dataset.planEdit));if(p)openPlanForm(p.title,p.day,p.note||'',p.id)});sec.querySelectorAll('[data-plan-delete]').forEach(b=>b.onclick=async()=>{const p=state.plans.find(x=>String(x.id)===String(b.dataset.planDelete));if(!p||!confirm('Удалить план «'+p.title+'» у вас обоих?'))return;setBusy(b,true);try{await api('/plans/'+p.id,{method:'DELETE'});await loadPlans();toast('План удалён у вас обоих')}catch(e){toast(e.message)}finally{setBusy(b,false)}});sec.querySelectorAll('[data-vote]').forEach(b=>b.onclick=async()=>{setBusy(b,true);try{const result=await api('/plans/'+b.dataset.vote+'/vote',{method:'POST'});await loadPlans();toast(result.selected?(result.votes>=2?'Вы оба выбрали этот план':'Ваш выбор сохранён'):'Вы отменили свой выбор')}catch(e){toast(e.message)}finally{setBusy(b,false)}});if($('#calendarDays'))renderCalendar();attachSectionCollapse(sec);}

const ADMIN_PLACE_CATS=['restaurant','cafe','park','cinema','bowling','billiards','karaoke','karting','pc_club','spa','spa_center','sauna','bathhouse','massage','ice_rink','paintball','mini_golf','water_park','tennis','table_tennis','pottery','arcade','quad_bikes','zoo','aquarium','ski_slope','ski_resort','horse_riding','climbing','ropes_course','trampoline_park','escape_room','laser_tag','adventure_park','theme_park','museum','indoor_playground','bar','pub','nightclub','wine_bar','hookah_lounge','brewery'];
const ADMIN_PLACE_LABELS={restaurant:'Ресторан',cafe:'Кафе',park:'Парк',cinema:'Кинотеатр',bowling:'Боулинг',billiards:'Бильярд',karaoke:'Караоке',karting:'Картинг',pc_club:'Компьютерный клуб',spa:'Спа',spa_center:'СПА-центр',sauna:'Сауна',bathhouse:'Баня / хамам',massage:'Массаж',ice_rink:'Каток',paintball:'Пейнтбол',mini_golf:'Мини-гольф',water_park:'Аквапарк',tennis:'Теннис',table_tennis:'Настольный теннис',pottery:'Гончарная мастерская',arcade:'Игровой зал',quad_bikes:'Квадроциклы',zoo:'Зоопарк',aquarium:'Океанариум',ski_slope:'Горнолыжный склон',ski_resort:'Горнолыжный курорт',horse_riding:'Конная прогулка',climbing:'Скалодром',ropes_course:'Верёвочный парк',trampoline_park:'Батутный центр',escape_room:'Квест',laser_tag:'Лазертаг',adventure_park:'Парк приключений',theme_park:'Парк развлечений',museum:'Музей',indoor_playground:'Детская площадка',bar:'Бар',pub:'Паб',nightclub:'Ночной клуб',wine_bar:'Винный бар',hookah_lounge:'Кальянная',brewery:'Пивоварня'};
async function openAdminPlaceForm(place={}){
 const editing=!!place.id;
 overlay('<span class="eyebrow">КАТАЛОГ МЕСТ</span><h2>'+(editing?'Редактировать место':'Добавить место')+'</h2><form id="adminPlaceForm" class="modal-form admin-form"><label>Название<input id="apName" required maxlength="120" value="'+esc(place.name||'')+'" placeholder="Например, парк или кафе"></label><label>Категория<select id="apCategory">'+ADMIN_PLACE_CATS.map(x=>'<option value="'+x+'" '+(place.category===x?'selected':'')+'>'+(ADMIN_PLACE_LABELS[x]||x)+'</option>').join('')+'</select></label><label>Город<input id="apCity" required maxlength="80" value="'+esc(place.city||state.pair?.city||'')+'"></label><label>Адрес<input id="apAddress" maxlength="180" value="'+esc(place.address||'')+'" placeholder="Улица, дом"></label><div class="admin-grid"><label>Широта<input id="apLat" required type="number" step="any" value="'+(place.lat??'')+'"></label><label>Долгота<input id="apLon" required type="number" step="any" value="'+(place.lon??'')+'"></label></div><label>Описание<textarea id="apDescription" rows="3" maxlength="500">'+esc(place.description||'')+'</textarea></label><label>Сайт или ссылка<input id="apWebsite" type="url" maxlength="240" value="'+esc(place.website||'')+'" placeholder="https://..."></label><label>Фотография (прямая ссылка)<input id="apImage" type="url" maxlength="500" value="'+esc(place.image_url||'')+'" placeholder="https://..."></label><small class="admin-help">Добавляйте фото именно этого места или официальный фотоматериал.</small><label class="admin-check"><input id="apActive" type="checkbox" '+(place.active===0?'':'checked')+'> Показывать в приложении</label><button class="primary-btn" type="submit">Сохранить место</button></form><button class="quiet-btn" id="apBack">Назад к каталогу</button>');
 $('#apBack').onclick=openAdminPlaces;
 $('#adminPlaceForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);const value=id=>$('#'+id).value;const payload={name:value('apName'),category:value('apCategory'),city:value('apCity'),address:value('apAddress'),lat:Number(value('apLat')),lon:Number(value('apLon')),description:value('apDescription'),website:value('apWebsite'),image_url:value('apImage'),active:$('#apActive').checked};try{await api(editing?'/admin/places/'+place.id:'/admin/places',{method:editing?'PUT':'POST',body:JSON.stringify(payload)});toast('Место сохранено');await openAdminPlaces()}catch(err){toast(err.message)}finally{setBusy(b,false)}};
}
async function openAdminPlaces(){
 try{
  const rows=await api('/admin/places');
  const cards=rows.map(p=>'<article class="admin-place-card '+(p.active?'':'is-disabled')+'">'+(p.image_url?'<img class="admin-place-thumb" src="'+esc(p.image_url)+'" alt="" loading="lazy">':'')+'<div><strong>'+esc(p.name)+'</strong><small>'+esc(ADMIN_PLACE_LABELS[p.category]||p.category)+' · '+esc(p.city)+'</small><small>'+esc(p.address||'Адрес не указан')+'</small></div><span class="admin-place-status">'+(p.active?'Активно':'Скрыто')+'</span><button class="outline-btn" data-edit-place="'+p.id+'">Изменить</button></article>').join('')||'<div class="empty-state">Каталог пока пуст. Добавьте первое место.</div>';
  overlay('<span class="eyebrow">УПРАВЛЕНИЕ КАТАЛОГОМ</span><h2>Проверенные места</h2><p class="admin-help">Добавленные места показываются пользователям в соответствующей категории, если они находятся не дальше 15 км от координат пары.</p><button class="primary-btn" id="adminAddPlace">+ Добавить место</button><div class="admin-place-list">'+cards+'</div><button class="quiet-btn" id="adminPlacesBack">Назад к панели</button>');
  $('#adminAddPlace').onclick=()=>openAdminPlaceForm();
  $('#adminPlacesBack').onclick=openAdminPanel;
  document.querySelectorAll('[data-edit-place]').forEach(btn=>btn.onclick=()=>openAdminPlaceForm(rows.find(p=>String(p.id)===btn.dataset.editPlace)));
 }catch(e){toast(e.message)}
}
async function openAdminAnalytics(){
 try{
  const d=await api('/admin/overview'),t=d.totals||{};
  const fmt=n=>Number(n||0).toLocaleString('ru-RU');
  const date=v=>{try{return new Date(String(v).replace(' ','T')+'Z').toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch{return v||'—'}};
  const recent=(d.recent||[]).map(x=>'<tr><td>'+esc(date(x.created_at))+'</td><td>'+esc(x.kind==='ai'?'Подбор ИИ':x.kind==='ai_provider'?'Провайдер ИИ':'Поиск мест')+'</td><td>'+esc(x.city||'—')+'</td><td>'+esc(x.category||x.source||'—')+'</td><td>'+fmt(x.result_count)+'</td><td class="'+(x.ok?'analytics-ok':'analytics-error')+'">'+(x.ok?'Успешно':esc(x.error||'Ошибка'))+'</td></tr>').join('');
  const cities=(d.cities||[]).map(x=>'<div class="analytics-row"><span>'+esc(x.city)+'</span><b>'+fmt(x.pairs)+' пар</b></div>').join('')||'<p class="admin-help">Пока нет городов.</p>';
  const pairRows=(d.pairs||[]).map(x=>'<div class="admin-city-row" data-pair="'+esc(x.id)+'"><div class="admin-city-fields"><label>Город<input data-city value="'+esc(x.city||'')+'" maxlength="80"></label><label>Широта<input data-lat type="number" step="any" value="'+(x.lat??'')+'"></label><label>Долгота<input data-lon type="number" step="any" value="'+(x.lon??'')+'"></label></div><div class="admin-city-footer"><small>Пара #'+fmt(x.id)+' · '+fmt(x.members)+' участника(ов)</small><button type="button" class="outline-btn" data-save-city>Сохранить</button></div></div>').join('')||'<p class="admin-help">Пока нет созданных пар.</p>';
  const cats=(d.categories||[]).map(x=>'<div class="analytics-row"><span>'+esc(x.category)+'</span><b>'+fmt(x.searches)+' запросов · '+fmt(x.places)+' мест</b></div>').join('')||'<p class="admin-help">Статистика появится после новых поисков.</p>';
  overlay('<span class="eyebrow">КОНТРОЛЬ КАЧЕСТВА</span><h2>Аналитика приложения</h2><div class="admin-stats analytics-stats"><span>Активны за 7 дней<b>'+fmt(t.active7)+'</b></span><span>Поисков за 7 дней<b>'+fmt(t.searches7)+'</b></span><span>Ошибок за 7 дней<b>'+fmt(t.errors7)+'</b></span><span>Планов за 30 дней<b>'+fmt(t.plans30)+'</b></span><span>Всего пользователей<b>'+fmt(t.users)+'</b></span><span>Всего пар<b>'+fmt(t.pairs)+'</b></span></div><div class="analytics-section"><h3>Города участников</h3>'+cities+'</div><div class="analytics-section"><h3>Управление городами и координатами</h3><p class="admin-help">Изменение города и координат применяется к выбранной паре и влияет на погоду и поиск мест.</p>'+pairRows+'</div><div class="analytics-section"><h3>Категории поиска за 7 дней</h3>'+cats+'</div><div class="analytics-section"><h3>Последние поиски и рекомендации</h3><div class="analytics-table-wrap"><table class="analytics-table"><thead><tr><th>Время</th><th>Тип</th><th>Город</th><th>Категория / источник</th><th>Мест</th><th>Результат</th></tr></thead><tbody>'+recent+'</tbody></table></div><p class="admin-help">Журнал собирается с момента установки аналитики. Старые поиски задним числом не учитываются.</p></div><button class="outline-btn" id="analyticsBack">Назад к настройкам</button><button class="quiet-btn" id="analyticsClose">Закрыть</button>');
  document.querySelectorAll('[data-save-city]').forEach(btn=>btn.onclick=async()=>{
   const row=btn.closest('[data-pair]');setBusy(btn,true);
   try{
    const value=selector=>row.querySelector(selector).value;
    await api('/admin/cities/'+row.dataset.pair,{method:'PUT',body:JSON.stringify({city:value('[data-city]'),lat:value('[data-lat]')===''?null:Number(value('[data-lat]')),lon:value('[data-lon]')===''?null:Number(value('[data-lon]'))})});
    toast('Город и координаты сохранены');
   }catch(e){toast(e.message)}finally{setBusy(btn,false)}
  });
  $('#analyticsBack').onclick=()=>openAdminPanel();
  $('#analyticsClose').onclick=closeModal;
 }catch(e){toast(e.message)}
}
async function openAdminPanel(){
 try{
  const data=await api('/admin/config'),c=data.config,cr=c.criteria,ai=c.ai,p=data.pair||{};
  const cats=x=>(x||[]).join(', ');
  overlay('<span class="eyebrow">УПРАВЛЕНИЕ ПРИЛОЖЕНИЕМ</span><h2>Панель администратора</h2><div class="admin-stats"><span>Пользователей <b>'+esc(data.stats?.users??'—')+'</b></span><span>Пар <b>'+esc(data.stats?.pairs??'—')+'</b></span><span>Планов <b>'+esc(data.stats?.plans??'—')+'</b></span></div><button type="button" class="outline-btn admin-analytics-btn" id="adminAnalytics">Аналитика и качество рекомендаций ↗</button><button type="button" class="outline-btn admin-analytics-btn" id="adminPlaces">Управление каталогом мест ↗</button><form id="adminForm" class="modal-form admin-form"><h3>Город и геолокация</h3><label>Город пары<input id="admCity" maxlength="80" value="'+esc(p.city||'')+'"></label><div class="admin-grid"><label>Широта<input id="admLat" type="number" step="any" value="'+(p.lat??'')+'"></label><label>Долгота<input id="admLon" type="number" step="any" value="'+(p.lon??'')+'"></label></div><h3>Критерии поиска мест</h3><label>Радиус поиска, метров<input id="admRadius" type="number" min="1000" max="50000" value="'+esc(cr.radius)+'"></label><div class="admin-grid"><label>Категорий за запрос<input id="admMaxCats" type="number" min="1" max="8" value="'+esc(cr.maxCategories)+'"></label><label>Мест в категории<input id="admMaxPlaces" type="number" min="1" max="15" value="'+esc(cr.maxPlaces)+'"></label></div><label>Активно — категории через запятую<input id="admActive" value="'+esc(cats(cr.categories.active))+'"></label><label>Романтика — категории через запятую<input id="admRomantic" value="'+esc(cats(cr.categories.romantic))+'"></label><label>Спокойно — категории через запятую<input id="admCalm" value="'+esc(cats(cr.categories.calm))+'"></label><label>По умолчанию — категории через запятую<input id="admDefault" value="'+esc(cats(cr.categories.default))+'"></label><p class="admin-help">Доступные категории: '+esc('bowling, billiards, cinema, karaoke, karting, pc_club, spa, ice_rink, restaurant, cafe, paintball, mini_golf, water_park, park, tennis, table_tennis, pottery, arcade, quad_bikes, zoo, aquarium, ski_slope, ski_resort, horse_riding, climbing, ropes_course, trampoline_park, escape_room, laser_tag, adventure_park, theme_park, museum, indoor_playground, spa_center, sauna, bathhouse, massage, bar, pub, nightclub, wine_bar, hookah_lounge, brewery')+'</p><h3>Искусственный интеллект</h3><label class="admin-check"><input id="admAiEnabled" type="checkbox" '+(ai.enabled?'checked':'')+'> Использовать ИИ для рекомендаций</label><label>Основной провайдер<select id="admProvider"><option value="auto" '+(ai.provider==='auto'?'selected':'')+'>Автоматически с резервом</option><option value="openrouter" '+(ai.provider==='openrouter'?'selected':'')+'>OpenRouter</option><option value="groq" '+(ai.provider==='groq'?'selected':'')+'>Groq</option><option value="google" '+(ai.provider==='google'?'selected':'')+'>Google Gemini</option></select></label><p class="admin-help">Подключённые ключи: OpenRouter — '+(data.providers.openrouter?'да':'нет')+' · Groq — '+(data.providers.groq?'да':'нет')+' · Google — '+(data.providers.google?'да':'нет')+'</p><label>Модель OpenRouter<input id="admOpenRouter" value="'+esc(ai.openrouterModel)+'"></label><label>Модель Groq<input id="admGroq" value="'+esc(ai.groqModel)+'"></label><label>Модель Gemini<input id="admGoogle" value="'+esc(ai.googleModel)+'"></label><label>Температура ИИ (0–1)<input id="admTemp" type="number" min="0" max="1" step="0.1" value="'+esc(ai.temperature)+'"></label><label>Системная инструкция ИИ<textarea id="admPrompt" rows="6" maxlength="6000" placeholder="Дополнительные правила для помощника…">'+esc(ai.systemPrompt||'')+'</textarea></label><button class="primary-btn" type="submit">Сохранить все настройки</button></form><button class="quiet-btn" id="closeAdmin">Закрыть</button>');
  $('#closeAdmin').onclick=closeModal;
   $('#adminAnalytics').onclick=openAdminAnalytics;
   $('#adminPlaces').onclick=openAdminPlaces;
  $('#adminForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);const split=id=>$('#'+id).value.split(',').map(x=>x.trim()).filter(Boolean);try{await api('/admin/config',{method:'PUT',body:JSON.stringify({pair:{city:$('#admCity').value,lat:$('#admLat').value===''?null:Number($('#admLat').value),lon:$('#admLon').value===''?null:Number($('#admLon').value)},config:{criteria:{radius:Number($('#admRadius').value),maxCategories:Number($('#admMaxCats').value),maxPlaces:Number($('#admMaxPlaces').value),categories:{active:split('admActive'),romantic:split('admRomantic'),calm:split('admCalm'),default:split('admDefault')}},ai:{enabled:$('#admAiEnabled').checked,provider:$('#admProvider').value,openrouterModel:$('#admOpenRouter').value,groqModel:$('#admGroq').value,googleModel:$('#admGoogle').value,temperature:Number($('#admTemp').value),systemPrompt:$('#admPrompt').value}}})});closeModal();await boot();toast('Настройки сохранены и применены')}catch(err){toast(err.message)}finally{setBusy(b,false)}};
 }catch(e){toast(e.message)}
}

let timelineFilter='all';
function timelineDateLabel(value){
 if(!value)return 'Дата не указана';
 const d=new Date(String(value).length===10?value+'T12:00:00':value);
 return Number.isNaN(d.getTime())?'Дата не указана':d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
}
function memoryMediaMarkup(attachments,extraClass=''){
 const items=Array.isArray(attachments)?attachments:[];
 if(!items.length)return '';
 return '<div class="memory-attachments '+extraClass+'">'+items.map(a=>{
  const url=esc(a.url||'');
  const caption=a.caption?'<small>'+esc(a.caption)+'</small>':'';
  return a.kind==='video'
   ? '<div class="memory-attachment"><video controls playsinline preload="metadata" src="'+url+'"></video>'+caption+'</div>'
   : '<div class="memory-attachment"><a href="'+url+'" target="_blank" rel="noopener"><img src="'+url+'" alt="Фото из воспоминания" loading="lazy"></a>'+caption+'</div>';
 }).join('')+'</div>';
}
function buildTimeline(){
 const events=[];
 (state.memories||[]).forEach(x=>events.push({type:'memory',date:x.day,title:x.title,place:x.place,detail:x.comment,photo:x.photo,attachments:x.attachments||[],rating:x.rating,id:x.id,sort:x.day||''}));
 (state.plans||[]).forEach(x=>events.push({type:'plan',date:x.day,title:x.title,detail:x.note,status:(x.votes||[]).length>=2?'План выбрали оба':'Общий план',sort:x.day||''}));
 (state.placeReviews||[]).forEach(x=>events.push({type:'place',date:x.created_at,title:x.name,place:[x.city,x.address].filter(Boolean).join(' · '),detail:x.comment,rating:x.rating,sort:x.created_at||''}));
 (state.importantDates||[]).forEach(x=>events.push({type:'date',date:x.event_date,title:x.title,detail:x.repeat_yearly?'Повторяется каждый год':'Важная дата',sort:x.event_date||''}));
 completedWishRows().forEach(x=>{const item=x.item||x;const date=item.completed_at||item.completedAt||x.completed_at||item.target_date||x.target_date||'';events.push({type:'wish',date,title:item.title||x.title,detail:item.description||item.note||'Исполненное желание',photo:item.image_url||x.image_url,sort:date||''})});
 return events.sort((a,b)=>{if(a.sort&&b.sort)return String(b.sort).localeCompare(String(a.sort));if(a.sort)return -1;if(b.sort)return 1;return 0});
}
function relationshipDayCount(start){
 const a=new Date(start+'T12:00:00'),b=new Date();b.setHours(12,0,0,0);
 return Math.max(0,Math.floor((b-a)/86400000));
}
function relationshipAnniversary(start){
 const source=parse(start),now=new Date(),year=now.getFullYear();
 const make=y=>new Date(y,source.getMonth(),Math.min(source.getDate(),new Date(y,source.getMonth()+1,0).getDate()));
 let next=make(year);if(next<new Date(now.getFullYear(),now.getMonth(),now.getDate()))next=make(year+1);
 return next;
}
function relationshipDateCacheKey(pair){return pair?.id?'nashi-relationship-start-v1-'+pair.id:null}
function restoreRelationshipDate(pair){
 if(!pair)return;
 const key=relationshipDateCacheKey(pair),current=pair.relationship_start_date||pair.relationshipStartDate||'';
 if(/^\d{4}-\d{2}-\d{2}$/.test(current)){
  try{if(key)localStorage.setItem(key,current)}catch{}
  return;
 }
 if(!key)return;
 // If the server field is temporarily empty, recover the last date saved on this device.
 // The relationship date form has no "clear date" action, so a cached valid date is safe to restore.
 try{const cached=localStorage.getItem(key);if(/^\d{4}-\d{2}-\d{2}$/.test(cached||''))pair.relationship_start_date=cached}catch{}
}
function renderRelationshipStory(){
 const start=state.pair?.relationship_start_date||state.pair?.relationshipStartDate,headline=$('#relationshipHeadline'),sub=$('#relationshipSubline'),counter=$('#relationshipCounter'),button=$('#setRelationshipDate');
 if(!headline||!sub||!counter)return;
 if(!start){headline.textContent='Ваша история начинается здесь';sub.textContent='Укажите дату, с которой начались ваши отношения — она будет общей для вас обоих.';counter.hidden=true;button.textContent='Указать дату';return}
 const days=relationshipDayCount(start),date=parse(start),next=relationshipAnniversary(start),now=new Date(),thisYearAnniversary=new Date(now.getFullYear(),date.getMonth(),Math.min(date.getDate(),new Date(now.getFullYear(),date.getMonth()+1,0).getDate())),years=Math.max(0,now.getFullYear()-date.getFullYear()-(thisYearAnniversary>new Date(now.getFullYear(),now.getMonth(),now.getDate())?1:0)),until=Math.round((new Date(next.getFullYear(),next.getMonth(),next.getDate())-new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()))/86400000);
 headline.textContent=years?years+' '+(years===1?'год':years>=2&&years<=4?'года':'лет')+' вашей истории':'Всё только начинается';
 sub.textContent='Вместе с '+date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
 $('#relationshipDays').textContent=days.toLocaleString('ru-RU');
 $('#relationshipNext').textContent=until===0?'Сегодня ваша годовщина':until===1?'До следующей годовщины — 1 день':'До следующей годовщины — '+until+' дн.';
 counter.hidden=false;button.textContent='Изменить дату';
}
function openRelationshipDateForm(){
 if(!requireTelegram())return;
 const current=state.pair?.relationship_start_date||state.pair?.relationshipStartDate||'';
 overlay('<span class="eyebrow">ВАША ОБЩАЯ ИСТОРИЯ</span><h2>Когда начались отношения?</h2><p>Эта дата будет общей для вас обоих. Её можно будет изменить позже.</p><form id="relationshipDateForm" class="modal-form"><label>Дата начала отношений<input id="relationshipStartDate" type="date" required max="'+iso(today())+'" value="'+esc(current)+'"></label><button class="primary-btn" type="submit">Сохранить дату</button></form>');
 $('#relationshipDateForm').onsubmit=async e=>{e.preventDefault();const btn=e.submitter;setBusy(btn,true);try{const value=$('#relationshipStartDate').value;await api('/relationship-start-date',{method:'PUT',body:JSON.stringify({start_date:value})});state.pair.relationship_start_date=value;try{const key=relationshipDateCacheKey(state.pair);if(key)localStorage.setItem(key,value)}catch{}closeModal();renderRelationshipStory();toast('Дата вашей истории сохранена для вас обоих')}catch(err){toast(err.message)}finally{setBusy(btn,false)}};
}
function openStoryBook(){
 const all=buildTimeline().filter(x=>x.type!=='plan'||x.status==='План выбрали оба');
 const events=[...all].sort((a,b)=>String(a.sort||'').localeCompare(String(b.sort||'')));
 const start=state.pair?.relationship_start_date||state.pair?.relationshipStartDate,photos=events.reduce((n,x)=>n+(x.photo?1:0)+(Array.isArray(x.attachments)?x.attachments.filter(a=>a.kind==='photo').length:0),0);
 const yearOf=x=>{const raw=String(x.date||'');if(/^\d{4}/.test(raw))return raw.slice(0,4);const d=new Date(raw);return Number.isNaN(d.getTime())?'Без даты':String(d.getFullYear())};
 const groups={};events.forEach(x=>(groups[yearOf(x)]??=[]).push(x));
 const typeNames={memory:'Воспоминание',plan:'Общий план',place:'Место',date:'Важная дата',wish:'Исполненная мечта'};
 const chapters=Object.entries(groups).map(([year,items])=>'<section class="story-book-chapter"><h3 class="story-book-year">'+esc(year==='Без даты'?year:'Глава '+year)+'</h3>'+items.map(x=>'<article class="story-book-entry '+(x.photo||x.attachments?.length?'has-photo':'')+'">'+(x.photo?'<img src="'+esc(x.photo)+'" alt="" loading="lazy">':'')+'<div><small>'+esc(typeNames[x.type]||'Событие')+' · '+esc(timelineDateLabel(x.date))+'</small><h3>'+esc(x.title||'Без названия')+'</h3>'+(x.place?'<p>'+esc(x.place)+'</p>':'')+(x.detail?'<p>'+esc(x.detail)+'</p>':'')+memoryMediaMarkup(x.attachments,'storybook-media')+(x.type==='place'?'<b>'+esc(x.rating)+'/10</b>':'')+'</div></article>').join('')+'</section>').join('');
 const cover=start?'<p class="story-book-date">Вместе с '+esc(timelineDateLabel(start))+'</p>':'<p class="story-book-date">Наша общая история</p>';
 const summary='<div class="story-book-summary"><span><b>'+events.length+'</b> событий</span><span><b>'+photos+'</b> фотографий</span><span><b>'+Object.keys(groups).filter(x=>x!=='Без даты').length+'</b> лет в книге</span></div>';
 const pages=events.length?chapters:'<p class="empty-state">Пока недостаточно записей. Сохраняйте воспоминания, места и важные события — они соберутся в книгу.</p>';
 overlay('<div class="story-book-content"><div class="story-book-cover"><span class="eyebrow">НАШИ ВЫХОДНЫЕ · АЛЬБОМ ДВОИХ</span><h2>Наша история</h2>'+cover+summary+'<span class="story-book-cover-mark">∞</span></div><div class="story-book-pages">'+pages+'</div>'+'</div><div class="modal-actions story-book-actions"><button class="primary-btn" id="printStoryBook" '+(events.length?'':'disabled')+'>Распечатать / сохранить PDF</button><button class="quiet-btn" id="closeStoryBook">Закрыть</button></div>');
 $('#closeStoryBook').onclick=closeModal;
 $('#printStoryBook').onclick=()=>window.print();
}
function monthlyRecapEvents(date){const key=iso(date).slice(0,7);return buildTimeline().filter(x=>String(x.date||'').slice(0,7)===key&&(x.type!=='plan'||x.status==='План выбрали оба')).sort((a,b)=>String(b.sort||'').localeCompare(String(a.sort||'')));}
function recapPlural(n,one,few,many){const x=Math.abs(n)%100,last=x%10;return x>10&&x<20?many:last>1&&last<5?few:last===1?one:many}
function renderMonthlyRecap(){
 const label=$('#recapMonthLabel'),stats=$('#monthlyRecapStats'),copy=$('#monthlyRecapCopy'),highlights=$('#monthlyRecapHighlights');if(!label||!stats||!copy||!highlights)return;
 const date=state.recapMonth||new Date(new Date().getFullYear(),new Date().getMonth(),1),current=new Date(new Date().getFullYear(),new Date().getMonth(),1),monthLabel=date.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
 label.textContent=monthLabel.charAt(0).toLocaleUpperCase('ru-RU')+monthLabel.slice(1);
 const events=monthlyRecapEvents(date),memories=events.filter(x=>x.type==='memory'),plans=events.filter(x=>x.type==='plan'),places=events.filter(x=>x.type==='place'),wishes=events.filter(x=>x.type==='wish'),photos=events.reduce((n,x)=>n+(x.photo?1:0)+(x.attachments||[]).filter(a=>a.kind==='photo').length,0);
 stats.innerHTML=[['События',events.length],['Воспоминания',memories.length],['Фото',photos],['Новые места',places.length]].map(([name,value])=>'<div><strong>'+value+'</strong><small>'+name+'</small></div>').join('');
 const pieces=[];if(memories.length)pieces.push(memories.length+' '+recapPlural(memories.length,'воспоминание','воспоминания','воспоминаний'));if(plans.length)pieces.push(plans.length+' '+recapPlural(plans.length,'совместный план','совместных плана','совместных планов'));if(places.length)pieces.push(places.length+' '+recapPlural(places.length,'новое место','новых места','новых мест'));if(wishes.length)pieces.push(wishes.length+' '+recapPlural(wishes.length,'исполненная мечта','исполненные мечты','исполненных мечт'));
 copy.textContent=events.length?'В '+monthLabel+' вы вместе сохранили '+events.length+' '+recapPlural(events.length,'событие','события','событий')+(pieces.length?' — '+pieces.join(', '):'')+'. '+(memories[0]?.title?'Один из тёплых моментов: «'+memories[0].title+'».':'Каждая запись стала частью вашей общей истории.'):'В '+monthLabel+' пока нет сохранённых событий. Когда появятся воспоминания, планы и открытия, здесь сложится ваша маленькая история месяца.';
 const featured=events.filter(x=>x.type==='memory'||x.type==='wish'||x.type==='place').slice(0,3);
 highlights.innerHTML=featured.map(x=>'<article class="monthly-recap-highlight">'+(x.photo?'<img src="'+esc(x.photo)+'" alt="" loading="lazy">':'')+'<div><small>'+esc(x.type==='memory'?'Воспоминание':x.type==='wish'?'Исполненная мечта':'Новое место')+' · '+esc(timelineDateLabel(x.date))+'</small><strong>'+esc(x.title||'Без названия')+'</strong></div></article>').join('');
 if(!featured.length)highlights.innerHTML='<p class="monthly-recap-empty">'+(events.length?'В этом месяце есть события — откройте итоги, чтобы посмотреть подробности.':'Сохраните первый совместный момент этого месяца.')+'</p>';
 const next=new Date(date.getFullYear(),date.getMonth()+1,1);$('#recapPrev').disabled=false;$('#recapNext').disabled=next>current;
}
function openMonthlyRecap(){
 const date=state.recapMonth||new Date(),events=monthlyRecapEvents(date),monthLabel=date.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}),photos=events.reduce((n,x)=>n+(x.photo?1:0)+(x.attachments||[]).filter(a=>a.kind==='photo').length,0),names={memory:'Воспоминание',plan:'Совместный план',place:'Новое место',date:'Важная дата',wish:'Исполненная мечта'};
 const pages=events.length?'<div class="story-book-pages">'+events.map(x=>'<article class="story-book-entry '+(x.photo||x.attachments?.length?'has-photo':'')+'">'+(x.photo?'<img src="'+esc(x.photo)+'" alt="" loading="lazy">':'')+'<div><small>'+esc(names[x.type]||'Событие')+' · '+esc(timelineDateLabel(x.date))+'</small><h3>'+esc(x.title||'Без названия')+'</h3>'+(x.place?'<p>'+esc(x.place)+'</p>':'')+(x.detail?'<p>'+esc(x.detail)+'</p>':'')+memoryMediaMarkup(x.attachments,'storybook-media')+(x.type==='place'?'<b>'+esc(x.rating)+'/10</b>':'')+'</div></article>').join('')+'</div>':'<p class="empty-state">В этом месяце пока нет сохранённых событий. Ваша история начнётся с первого воспоминания.</p>';
 const title=monthLabel.charAt(0).toLocaleUpperCase('ru-RU')+monthLabel.slice(1);
 overlay('<div class="story-book-content"><div class="story-book-cover"><span class="eyebrow">НАШИ ВЫХОДНЫЕ · ИТОГИ МЕСЯЦА</span><h2>'+esc(title)+'</h2><p class="story-book-date">Ещё одна глава вашей общей истории</p><div class="story-book-summary"><span><b>'+events.length+'</b> событий</span><span><b>'+photos+'</b> фотографий</span></div><span class="story-book-cover-mark">∞</span></div>'+pages+'</div><div class="modal-actions story-book-actions"><button class="primary-btn" id="printMonthlyRecap" '+(events.length?'':'disabled')+'>Сохранить как PDF</button><button class="quiet-btn" id="closeMonthlyRecap">Закрыть</button></div>');
 $('#closeMonthlyRecap').onclick=closeModal;$('#printMonthlyRecap').onclick=()=>window.print();
}
function yearlyRecapEvents(year){
 const key=String(year);
 return buildTimeline().filter(x=>String(x.date||'').slice(0,4)===key&&(x.type!=='plan'||x.status==='План выбрали оба')).sort((a,b)=>String(b.sort||'').localeCompare(String(a.sort||'')));
}
function renderYearlyRecap(){
 const label=$('#annualRecapYear'),stats=$('#annualRecapStats'),copy=$('#annualRecapCopy'),highlights=$('#annualRecapHighlights');
 if(!label||!stats||!copy||!highlights)return;
 const year=Number(state.recapYear)||new Date().getFullYear(),currentYear=new Date().getFullYear(),events=yearlyRecapEvents(year);
 const memories=events.filter(x=>x.type==='memory'),plans=events.filter(x=>x.type==='plan'),places=events.filter(x=>x.type==='place'),wishes=events.filter(x=>x.type==='wish');
 const photos=events.reduce((n,x)=>n+(x.photo?1:0)+(x.attachments||[]).filter(a=>a.kind==='photo').length,0);
 label.textContent=String(year);
 stats.innerHTML=[['События',events.length],['Воспоминания',memories.length],['Фото',photos],['Места',places.length],['Планы',plans.length],['Мечты',wishes.length]].map(([name,value])=>'<div><strong>'+value+'</strong><small>'+name+'</small></div>').join('');
 const months=new Set(events.map(x=>String(x.date||'').slice(0,7)).filter(x=>x.length===7&&x[4]==='-'&&x.slice(0,4)===String(year)));
 const first=memories[0]||events[0];
 copy.textContent=events.length?'За '+year+' год у вас '+events.length+' '+recapPlural(events.length,'совместное событие','совместных события','совместных событий')+'. Вы сохранили '+memories.length+' '+recapPlural(memories.length,'воспоминание','воспоминания','воспоминаний')+', открыли '+places.length+' '+recapPlural(places.length,'новое место','новых места','новых мест')+', создали '+plans.length+' '+recapPlural(plans.length,'общий план','общих плана','общих планов')+' и исполнили '+wishes.length+' '+recapPlural(wishes.length,'мечту','мечты','мечт')+'. '+(first?.title?'Одна из глав этой истории — «'+first.title+'».':'')+' Вы были активны в '+months.size+' месяцах года.':'За '+year+' год пока нет сохранённых совместных событий. Когда будете добавлять воспоминания, планы и открытия, здесь появится ваша общая летопись.';
 const featured=events.filter(x=>x.type==='memory'||x.type==='wish'||x.type==='place').slice(0,4);
 highlights.innerHTML=featured.map(x=>'<article class="monthly-recap-highlight">'+(x.photo?'<img src="'+esc(x.photo)+'" alt="" loading="lazy">':'')+'<div><small>'+esc(x.type==='memory'?'Воспоминание':x.type==='wish'?'Исполненная мечта':'Новое место')+' · '+esc(timelineDateLabel(x.date))+'</small><strong>'+esc(x.title||'Без названия')+'</strong></div></article>').join('');
 if(!featured.length)highlights.innerHTML='<p class="monthly-recap-empty">В этом году пока нет сохранённых моментов.</p>';
 $('#annualRecapPrev').disabled=false;
 $('#annualRecapNext').disabled=year>=currentYear;
}
function openYearlyRecap(){
 const year=Number(state.recapYear)||new Date().getFullYear(),events=yearlyRecapEvents(year);
 const photos=events.reduce((n,x)=>n+(x.photo?1:0)+(x.attachments||[]).filter(a=>a.kind==='photo').length,0);
 const names={memory:'Воспоминание',plan:'Совместный план',place:'Новое место',date:'Важная дата',wish:'Исполненная мечта'};
 const grouped=new Map();
 events.forEach(x=>{const key=String(x.date||'').slice(0,7)||'undated';if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(x)});
 const pages=events.length?'<div class="story-book-pages">'+Array.from(grouped.entries()).map(([key,items])=>'<section class="story-book-chapter"><h3 class="story-book-year">'+(key==='undated'?'Без даты':esc(new Date(key+'-02T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'})))+'</h3>'+items.map(x=>'<article class="story-book-entry '+(x.photo||x.attachments?.length?'has-photo':'')+'">'+(x.photo?'<img src="'+esc(x.photo)+'" alt="">':'')+'<div><small>'+esc(names[x.type]||'Событие')+' · '+esc(timelineDateLabel(x.date))+'</small><h3>'+esc(x.title||'Без названия')+'</h3>'+(x.place?'<p>'+esc(x.place)+'</p>':'')+(x.detail?'<p>'+esc(x.detail)+'</p>':'')+memoryMediaMarkup(x.attachments,'storybook-media')+(x.type==='place'?'<b>'+esc(x.rating)+'/10</b>':'')+'</div></article>').join('')+'</section>').join('')+'</div>':'<p class="empty-state">За '+year+' год пока нет записей. Ваша история начнётся с первого сохранённого момента.</p>';
 overlay('<div class="story-book-content"><div class="story-book-cover"><span class="eyebrow">НАШИ ВЫХОДНЫЕ · ИТОГИ ГОДА</span><h2>'+year+' год</h2><p class="story-book-date">Ещё одна большая глава вашей общей истории</p><div class="story-book-summary"><span><b>'+events.length+'</b> событий</span><span><b>'+photos+'</b> фотографий</span></div><span class="story-book-cover-mark">∞</span></div>'+pages+'</div><div class="modal-actions story-book-actions"><button class="primary-btn" id="printYearlyRecap" '+(events.length?'':'disabled')+'>Сохранить как PDF</button><button class="quiet-btn" id="closeYearlyRecap">Закрыть</button></div>');
 $('#closeYearlyRecap').onclick=closeModal;
 $('#printYearlyRecap').onclick=()=>window.print();
}
function renderVisited(){
 const items=state.memories||[],n=items.length;
 $('#visitedCount').textContent=n+' '+(n===1?'воспоминание':n>=2&&n<=4?'воспоминания':'воспоминаний');
 $('#visitedList').textContent=n?items.slice(0,4).map(x=>x.title).join(' · '):'Здесь будут ваши совместные открытия.';
 renderAchievements();
 const host=$('#memoryTimeline');if(!host)return;
 const events=buildTimeline(),filters=[['all','Всё'],['memory','Воспоминания'],['plan','Планы'],['place','Места'],['date','Важные даты'],['wish','Исполненные мечты']];
 const visible=timelineFilter==='all'?events:events.filter(x=>x.type===timelineFilter);
 const labels={memory:'Воспоминание',plan:'Общий план',place:'Оценка места',date:'Важная дата',wish:'Исполненная мечта'};
 host.innerHTML='<div class="timeline-toolbar"><div class="timeline-filters">'+filters.map(x=>'<button type="button" class="timeline-filter '+(timelineFilter===x[0]?'active':'')+'" data-timeline-filter="'+x[0]+'" aria-pressed="'+(timelineFilter===x[0])+'">'+x[1]+'</button>').join('')+'</div><span class="timeline-total">'+visible.length+' событий</span></div>'+
 (visible.length?'<div class="timeline-list">'+visible.map(x=>'<article class="timeline-event timeline-'+x.type+'">'+(x.photo?'<img class="timeline-photo" src="'+esc(x.photo)+'" alt="" loading="lazy">':'<span class="timeline-marker" aria-hidden="true"></span>')+'<div class="timeline-event-copy"><div class="timeline-event-meta"><span>'+labels[x.type]+'</span><time>'+esc(timelineDateLabel(x.date))+'</time></div><strong>'+esc(x.title||'Без названия')+'</strong>'+(x.place?'<small>'+esc(x.place)+'</small>':'')+(x.detail?'<p>'+esc(x.detail)+'</p>':'')+memoryMediaMarkup(x.attachments,'timeline-media')+(x.type==='place'?'<span class="timeline-score">'+esc(x.rating)+'/10</span>':'')+(x.type==='memory'?'<div class="memory-entry-bottom"><span>Оценка: '+('★'.repeat(Number(x.rating)||0))+'</span><button class="quiet-btn" type="button" data-memory-repeat="'+x.id+'">Повторить день</button><button class="quiet-btn" type="button" data-memory-delete="'+x.id+'">Удалить</button></div>':'')+(x.status?'<small class="timeline-status">'+esc(x.status)+'</small>':'')+'</div></article>').join('')+'</div>':'<div class="empty-state">'+(events.length?'В этой категории пока нет событий.':'Здесь пока пусто. Сохраняйте совместные дни, планы и впечатления — они появятся в вашей хронике.')+'</div>');
 host.querySelectorAll('[data-timeline-filter]').forEach(button=>button.addEventListener('click',()=>{timelineFilter=button.dataset.timelineFilter;renderVisited()}));
  renderMonthlyRecap();
  renderYearlyRecap();
}
function wishProgress(item){
 if(item?.done||item?.completed)return 100;
 if(typeof item?.prog==='number')return Math.max(0,Math.min(100,item.prog));
 if(typeof item?.progress==='number'&&item.progress>=100)return 100;
 const steps=Array.isArray(item?.steps)?item.steps:[];
 return steps.length?Math.round(steps.filter(x=>x.d).length/steps.length*100):0;
}
function completedWishRows(){return (state.wishItems||[]).filter(x=>x.kind==='wish'&&wishProgress(x.item||x)>=100)}
function renderCompletedWishes(){
 const host=$('#completedWishes'),list=$('#completedWishesList'),meta=$('#completedWishesMeta');
 if(!host||!list)return;
 const items=completedWishRows();
 host.hidden=!items.length;
 if(meta)meta.textContent=items.length+' '+(items.length===1?'исполненное желание':items.length>=2&&items.length<=4?'исполненных желания':'исполненных желаний');
 list.innerHTML=items.slice(0,5).map(row=>{const item=row.item||row,linked=!!item.memoryCreated;return '<article class="completed-wish-item"><div><strong>'+esc(item.title||row.title||'Исполненное желание')+'</strong><small>'+esc(item.note||item.description||'Вы отметили эту мечту как исполненную')+'</small></div>'+(linked?'<span class="completed-wish-linked">В воспоминаниях</span>':'<button class="quiet-btn" type="button" data-wish-memory="'+row.id+'">Сохранить в воспоминания</button>')+'</article>'}).join('');
}
function renderAchievements(){
 const mem=state.memories?.length||0,plans=state.plans||[],check=state.checklist||[];
 const confirmed=plans.filter(p=>(p.votes||[]).length>=2||p.status==='confirmed').length,ready=check.filter(x=>x.completed).length,wishes=completedWishRows().length;
 if($('#achievementMemories'))$('#achievementMemories').textContent=mem;
 if($('#achievementPlans'))$('#achievementPlans').textContent=confirmed;
 if($('#achievementReady'))$('#achievementReady').textContent=ready;
 if($('#achievementWishes'))$('#achievementWishes').textContent=wishes;
 const reviews=state.placeReviews||[];
 if($('#achievementPlaces'))$('#achievementPlaces').textContent=reviews.length;
 if($('#achievementDates'))$('#achievementDates').textContent=(state.importantDates||[]).length;
 const highlight=$('#memoryHighlight');
 if(highlight){
  const best=[...reviews].filter(x=>Number.isFinite(Number(x.rating))).sort((a,b)=>Number(b.rating)-Number(a.rating))[0];
  highlight.hidden=!best;
  if(best){
   $('#memoryFavoriteName').textContent=best.name||'Без названия';
   $('#memoryFavoriteMeta').textContent=[best.city,reviews.length+' '+(reviews.length===1?'оценённое место':reviews.length>=2&&reviews.length<=4?'оценённых места':'оценённых мест')].filter(Boolean).join(' · ');
   $('#memoryFavoriteScore').textContent=Number(best.rating)+'/10';
  }
 }
 renderCompletedWishes();
}
let memoriesRequestId=0;
async function loadMemories(){const requestId=++memoriesRequestId;try{const items=await api('/memories');if(requestId!==memoriesRequestId)return;state.memories=items;renderVisited()}catch(e){if(requestId===memoriesRequestId)console.warn(e)}}

function daysUntilEvent(event){
 const now=new Date(),todayDate=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const source=parse(event.event_date);
 let target=source;
 if(event.repeat_yearly){
  const month=source.getMonth(),day=source.getDate();
  const makeTarget=year=>new Date(year,month,Math.min(day,new Date(year,month+1,0).getDate()));
  target=makeTarget(todayDate.getFullYear());
  if(target<todayDate)target=makeTarget(todayDate.getFullYear()+1);
 }
 return Math.round((target-todayDate)/86400000);
}
function renderImportantDates(){
 const host=$('#importantDatesList');if(!host)return;
 const items=[...(state.importantDates||[])].sort((a,b)=>daysUntilEvent(a)-daysUntilEvent(b));
 const count=$('#importantDatesCount');if(count)count.textContent=items.length+' '+(items.length===1?'дата':items.length>=2&&items.length<=4?'даты':'дат');
 host.innerHTML=items.length?items.map(x=>{
  const left=daysUntilEvent(x),label=left===0?'Сегодня':left===1?'Завтра':left>1?'Через '+left+' дн.':'Дата прошла';
  const date=parse(x.event_date).toLocaleDateString('ru-RU',x.repeat_yearly?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'});
  return '<article class="important-date-item"><div class="important-date-icon" aria-hidden="true">♡</div><div class="important-date-copy"><strong>'+esc(x.title)+'</strong><small>'+esc(date)+(x.repeat_yearly?' · каждый год':'')+'</small></div><span class="date-countdown">'+label+'</span><button type="button" class="quiet-btn" data-date-edit="'+x.id+'" aria-label="Изменить: '+esc(x.title)+'">Изменить</button><button type="button" class="quiet-btn" data-date-delete="'+x.id+'" aria-label="Удалить: '+esc(x.title)+'">×</button></article>';
 }).join(''):'<div class="empty-state">Добавьте годовщину, день рождения или дату, важную для вас двоих.</div>';
}
function renderPolls(){
 const host=$('#pollsList');if(!host)return;const items=state.polls||[],mine=String(state.me?.tg_id||'');
 host.innerHTML=items.length?items.map(p=>{
  const votes=p.votes||[],total=votes.length,myVote=votes.find(v=>String(v.tg_id)===mine);
  const voteLabel=total%10===1&&total%100!==11?'голос':total%10>=2&&total%10<=4&&(total%100<12||total%100>14)?'голоса':'голосов';
  return '<article class="couple-poll"><div class="poll-heading"><strong>'+esc(p.question)+'</strong><button type="button" class="quiet-btn" data-poll-delete="'+p.id+'">Закрыть</button></div><div class="poll-options">'+(p.options||[]).map((opt,i)=>{
   const count=votes.filter(v=>Number(v.option_index)===i).length,percent=total?Math.round(count/total*100):0,chosen=!!(myVote&&Number(myVote.option_index)===i);
   return '<button type="button" class="poll-option '+(chosen?'chosen':'')+'" aria-label="'+esc('Голосовать: '+p.question+' — '+opt+'. Голосов: '+count+' из '+total)+'" aria-pressed="'+String(chosen)+'" data-poll-vote="'+p.id+'" data-option="'+i+'"><span class="poll-option-result"><span>'+esc(opt)+'</span><i aria-hidden="true"><b style="width:'+percent+'%"></b></i></span><strong class="poll-option-count">'+count+' <small>'+percent+'%</small></strong></button>';
  }).join('')+'</div><small class="poll-footnote">'+(myVote?'Ваш выбор сохранён. Его можно изменить.':'Выберите вариант — второй участник сможет проголосовать независимо.')+' · '+total+' '+voteLabel+'</small></article>';
 }).join(''):'<div class="empty-state">Создайте первый опрос: куда поехать, что посмотреть или как провести вечер.</div>';
}
function renderChecklist(){
 const host=$('#checklistList');if(!host)return;const items=[...(state.checklist||[])].sort((a,b)=>Number(!!a.completed)-Number(!!b.completed)),done=items.filter(x=>x.completed).length,total=items.length;
 host.innerHTML=total?'<div class="checklist-progress"><span>'+done+' из '+total+' готово</span><div role="progressbar" aria-label="Готовность списка сборов" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+done+'"><i style="width:'+(done/total*100)+'%"></i></div></div>'+items.map(x=>'<div class="checklist-item '+(x.completed?'done':'')+'"><label><input type="checkbox" data-checklist-toggle="'+x.id+'" aria-label="'+esc((x.completed?'Снять отметку: ':'Отметить как готовое: ')+x.title)+'" '+(x.completed?'checked':'')+'><span>'+esc(x.title)+'</span></label><button type="button" class="quiet-btn" data-checklist-delete="'+x.id+'" aria-label="Удалить пункт: '+esc(x.title)+'">×</button></div>').join(''):'<div class="empty-state">Добавьте первые вещи или дела, которые нужно подготовить к поездке.</div>';
}
function renderPlaceReviews(){
 const host=$('#placeReviewsList');if(!host)return;const items=state.placeReviews||[];
 host.innerHTML=items.length?items.map(r=>'<article class="important-date-item"><div class="important-date-icon" aria-hidden="true">★</div><div class="important-date-copy"><strong>'+esc(r.name)+'</strong><small>'+esc([r.city,r.address].filter(Boolean).join(' · '))+'</small>'+(r.comment?'<small>'+esc(r.comment)+'</small>':'')+'</div><span class="date-countdown">'+esc(r.rating)+'/10</span>'+(Number(r.rating)>=7?'<button type="button" class="quiet-btn" data-review-repeat="'+r.id+'">Сходить ещё раз</button>':'')+'<button type="button" class="quiet-btn" data-place-review-delete="'+r.id+'" aria-label="Удалить оценку">×</button></article>').join(''):'<div class="empty-state">Пока нет оценённых мест. Добавьте первое впечатление выше.</div>';
}
async function loadPlaceReviews(){state.placeReviews=await api('/place-reviews');renderPlaceReviews()}
document.addEventListener('submit',async e=>{
 const form=e.target.closest('#placeReviewForm');if(!form)return;e.preventDefault();const button=form.querySelector('button[type="submit"]'),feedback=$('#placeReviewFeedback');setBusy(button,true);if(feedback)feedback.textContent='';
 try{await api('/place-reviews',{method:'POST',body:JSON.stringify({name:$('#placeReviewName').value.trim(),city:$('#placeReviewCity').value.trim(),address:$('#placeReviewAddress').value.trim(),rating:Number($('#placeReviewRating').value),comment:$('#placeReviewComment').value.trim()})});form.reset();await loadPlaceReviews();if(feedback)feedback.textContent='Оценка сохранена. Катюша учтёт её в рекомендациях.';toast('Оценка места сохранена')}
 catch(err){if(feedback)feedback.textContent=err.message;else toast(err.message)}
 finally{setBusy(button,false)}
});
document.addEventListener('click',async e=>{
 const del=e.target.closest('[data-place-review-delete]');if(!del)return;if(!confirm('Удалить эту оценку?'))return;setBusy(del,true);try{await api('/place-reviews/'+del.dataset.placeReviewDelete,{method:'DELETE'});await loadPlaceReviews();toast('Оценка удалена')}catch(err){toast(err.message)}finally{if(del.isConnected)setBusy(del,false)}
});
let coupleSpaceRequestId=0;
async function loadCoupleSpace(){
 const requestId=++coupleSpaceRequestId;
 const results=await Promise.allSettled([api('/important-dates'),api('/polls'),api('/checklist'),api('/place-reviews')]);
 if(requestId!==coupleSpaceRequestId)return;
 if(results.every(x=>x.status==='rejected'))throw results[0].reason;
 if(results[0].status==='fulfilled')state.importantDates=results[0].value;
 if(results[1].status==='fulfilled')state.polls=results[1].value;
 if(results[2].status==='fulfilled')state.checklist=results[2].value;
 if(results[3].status==='fulfilled')state.placeReviews=results[3].value;
 results.forEach((x,i)=>{if(x.status==='rejected')console.warn(['Important dates','Polls','Checklist'][i]+' refresh failed',x.reason)});
 renderImportantDates();renderPolls();renderChecklist();renderPlaceReviews();renderAchievements();renderVisited();
}
async function compressMemoryPhoto(file){
 if(!file)return '';
 if(!file.type.startsWith('image/'))throw Error('Выберите файл изображения');
 if(file.size>15*1024*1024)throw Error('Фотография больше 15 МБ. Выберите файл поменьше.');
 const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось прочитать фотографию'));reader.readAsDataURL(file)});
 const img=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Не удалось открыть фотографию'));image.src=data});
 if(!img.naturalWidth||!img.naturalHeight)throw Error('Не удалось определить размер фотографии');
 const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
 let width=Math.max(1,Math.round(img.naturalWidth*scale)),height=Math.max(1,Math.round(img.naturalHeight*scale)),quality=.72,output='';
 for(let attempt=0;attempt<4;attempt++){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');if(!context)throw Error('Браузер не смог подготовить фотографию');
  context.drawImage(img,0,0,width,height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
  if(!blob)throw Error('Не удалось обработать фотографию');
  output=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось обработать фотографию'));reader.readAsDataURL(blob)});
  if(output.length<170000)return output;
  width=Math.max(1,Math.round(width*.78));height=Math.max(1,Math.round(height*.78));quality=Math.max(.45,quality-.08);
 }
 throw Error('Фотография слишком большая после сжатия. Выберите снимок меньшего размера.');
}
function openHomeEvening(){
 const ideas=[
  ["Кинотеатр дома","Выберите фильм, приготовьте попкорн и устройте вечер без телефонов.","Фильм · любимые снеки · плед"],
  ["Готовим вместе","Выберите новое блюдо, распределите роли и устройте домашнюю дегустацию.","Рецепт · продукты · музыка"],
  ["Вечер настольных игр","Достаньте настольную игру или придумайте мини-викторину друг о друге.","Игра · чай · маленький приз"],
  ["Домашний SPA","Тёплая ванна, маски, массаж плеч и спокойная музыка.","Уход · свечи · расслабление"],
  ["Фото-вечер","Пересмотрите старые снимки, выберите любимые и добавьте их в ваши воспоминания.","Фото · истории · общий альбом"],
  ["Путешествие с дивана","Выберите страну, приготовьте её блюдо и составьте список мест мечты.","Страна · кухня · карта желаний"]
 ];
 let index=Math.floor(Math.random()*ideas.length);
 const show=()=>{const x=ideas[index];$('#homeEveningIdea').innerHTML='<span class="eyebrow">ИДЕЯ ДЛЯ ДВОИХ</span><h3>'+esc(x[0])+'</h3><p>'+esc(x[1])+'</p><small>'+esc(x[2])+'</small>'};
 overlay('<span class="eyebrow">БЕЗ СБОРОВ И ДОРОГИ</span><h2>Домашний вечер</h2><div class="home-evening-idea" id="homeEveningIdea"></div><div class="modal-actions"><button class="outline-btn" id="nextHomeIdea">Другая идея</button><button class="primary-btn" id="saveHomeIdea">Добавить в планы</button></div>');
 show();
 $('#nextHomeIdea').onclick=()=>{index=(index+1)%ideas.length;show()};
 $('#saveHomeIdea').onclick=async()=>{const x=ideas[index],btn=$('#saveHomeIdea');setBusy(btn,true);try{await api('/plans',{method:'POST',body:JSON.stringify({day:iso(today()),title:x[0],note:x[1]+' '+x[2]})});closeModal();await loadPlans();toast('Идея добавлена в ваши общие планы')}catch(e){toast(e.message)}finally{setBusy(btn,false)}};
}
function openMemoryForm(memory=null,wish=null){
 if(!requireTelegram())return;
 const editing=!!memory,wishItem=wish?.item||{};
 const initialTitle=memory?.title||wishItem.title||'';
 const initialDay=memory?.day||wishItem.date||wishItem.due||iso(today());
 const initialPlace=memory?.place||'';
 const initialComment=memory?.comment||(wish?['Исполненное желание с нашей карты.',wishItem.note||''].filter(Boolean).join(' '):'');
 overlay('<span class="eyebrow">ВАША ОБЩАЯ ИСТОРИЯ</span><h2>'+(wish?'Сохранить исполненную мечту':editing?'Изменить воспоминание':'Сохранить воспоминание')+'</h2><form id="memoryForm" class="modal-form"><label>Что запомнилось?<input id="memoryTitle" maxlength="120" required placeholder="Например, наш первый поход к морю" value="'+esc(initialTitle)+'"></label><label>Дата<input id="memoryDay" type="date" required value="'+esc(initialDay)+'"></label><label>Место<input id="memoryPlace" maxlength="120" placeholder="Город или место" value="'+esc(initialPlace)+'"></label><label>Фотография<input id="memoryPhoto" type="file" accept="image/*"><small>'+(memory?.photo?'Текущая фотография сохранится, если не выбрать новую.':'Фото сожмётся перед сохранением.')+'</small></label><label>История<textarea id="memoryComment" maxlength="1000" rows="3" placeholder="Что хочется помнить об этом дне?">'+esc(initialComment)+'</textarea></label><label>Насколько особенным был этот день?<select id="memoryRating"><option value="5" selected>5 — незабываемо</option><option value="4">4 — очень здорово</option><option value="3">3 — хорошо</option><option value="2">2 — обычно</option><option value="1">1 — не задался</option></select></label><button class="primary-btn" type="submit">'+(editing?'Сохранить изменения':wish?'Добавить в нашу историю':'Сохранить воспоминание')+'</button></form>');
 $('#memoryForm').onsubmit=async e=>{
  e.preventDefault();const btn=e.submitter;setBusy(btn,true);
  const payload={title:$('#memoryTitle').value,day:$('#memoryDay').value,place:$('#memoryPlace').value,comment:$('#memoryComment').value,rating:Number($('#memoryRating').value),photo:''};
  try{
   const uploaded=await compressMemoryPhoto($('#memoryPhoto').files[0]);payload.photo=uploaded||memory?.photo||'';
   if(wish){
    const linkedItem={...wishItem,memoryCreated:true};
    await api('/wishmap/'+wish.id,{method:'PUT',body:JSON.stringify({item:linkedItem})});
    try{await api('/memories',{method:'POST',body:JSON.stringify(payload)})}
    catch(err){await api('/wishmap/'+wish.id,{method:'PUT',body:JSON.stringify({item:wishItem})});throw err}
    closeModal();await Promise.all([loadMemories(),loadWishmap()]);toast('Исполненная мечта сохранена в вашей истории');
   }else{
    await api(editing?'/memories/'+memory.id:'/memories',{method:editing?'PUT':'POST',body:JSON.stringify(payload)});
    closeModal();await loadMemories();toast(editing?'Изменения сохранены':'Воспоминание сохранено у вас обоих');
   }
  }catch(err){toast(err.message)}finally{setBusy(btn,false)}
 };
}
function openImportantDateForm(event=null){
 if(!requireTelegram())return;
 const editing=!!event;
 overlay('<span class="eyebrow">ВАШИ ОСОБЕННЫЕ ДНИ</span><h2>'+(editing?'Изменить важную дату':'Добавить важную дату')+'</h2><form id="importantDateForm" class="modal-form"><label>Что отмечаем?<input id="importantTitle" maxlength="120" required placeholder="Годовщина, день рождения…" value="'+esc(event?.title||'')+'"></label><label>Дата<input id="importantDay" type="date" required value="'+esc(event?.event_date||iso(today()))+'"></label><label class="check-label"><input id="importantRepeat" type="checkbox" '+(event?(Number(event.repeat_yearly)?'checked':''):'checked')+'> Повторять каждый год</label><label>Напомнить за<select id="importantRemind"><option value="0" '+(Number(event?.remind_days??1)===0?'selected':'')+'>В день события</option><option value="1" '+(Number(event?.remind_days??1)===1?'selected':'')+'>За 1 день</option><option value="3" '+(Number(event?.remind_days??1)===3?'selected':'')+'>За 3 дня</option><option value="7" '+(Number(event?.remind_days??1)===7?'selected':'')+'>За неделю</option><option value="14" '+(Number(event?.remind_days??1)===14?'selected':'')+'>За 2 недели</option><option value="30" '+(Number(event?.remind_days??1)===30?'selected':'')+'>За месяц</option></select></label><button class="primary-btn" type="submit">'+(editing?'Сохранить изменения':'Сохранить дату')+'</button></form>');
 $('#importantDateForm').onsubmit=async e=>{e.preventDefault();const btn=e.submitter;setBusy(btn,true);const payload={title:$('#importantTitle').value.trim(),event_date:$('#importantDay').value,repeat_yearly:$('#importantRepeat').checked,remind_days:Number($('#importantRemind').value)};let savedAsNew=false;try{if(editing){try{await api('/important-dates/'+event.id,{method:'PUT',body:JSON.stringify(payload)})}catch(err){if(!/Дата не найдена/i.test(err.message))throw err;await api('/important-dates',{method:'POST',body:JSON.stringify(payload)});savedAsNew=true}}else await api('/important-dates',{method:'POST',body:JSON.stringify(payload)});closeModal();await loadCoupleSpace();toast(savedAsNew?'Старая запись не найдена — годовщина добавлена заново.':'Дата сохранена. Напоминание настроено.')}catch(err){toast(err.message)}finally{setBusy(btn,false)}};
}

function openPollForm(){
 if(!requireTelegram())return;
 overlay('<span class="eyebrow">РЕШАЕМ ВДВОЁМ</span><h2>Создать опрос</h2><form id="pollForm" class="modal-form"><label>Что выбираем?<input id="pollQuestion" maxlength="180" required placeholder="Например, куда поедем в субботу?"></label><label>Варианты — каждый с новой строки<textarea id="pollOptions" rows="5" required placeholder="Море\nГоры\nПрогулка по городу"></textarea></label><small>От 2 до 5 вариантов. Каждый из вас сможет проголосовать и изменить свой выбор.</small><button class="primary-btn" type="submit">Создать опрос</button></form>');
 $('#pollForm').onsubmit=async e=>{e.preventDefault();const btn=e.submitter,options=$('#pollOptions').value.split('\n').map(x=>x.trim()).filter(Boolean);setBusy(btn,true);try{await api('/polls',{method:'POST',body:JSON.stringify({question:$('#pollQuestion').value,options})});closeModal();await loadCoupleSpace();toast('Опрос создан для вас обоих')}catch(err){toast(err.message)}finally{setBusy(btn,false)}};
}
function openChecklistForm(){
 if(!requireTelegram())return;
 overlay('<span class="eyebrow">ПОДГОТОВКА К ПОЕЗДКЕ</span><h2>Добавить пункт</h2><form id="checklistForm" class="modal-form"><label>Что нужно подготовить?<input id="checklistTitle" maxlength="160" required placeholder="Паспорта, зарядки, лекарства…"></label><button class="primary-btn" type="submit">Добавить в список</button></form>');
 $('#checklistForm').onsubmit=async e=>{e.preventDefault();const btn=e.submitter;setBusy(btn,true);try{await api('/checklist',{method:'POST',body:JSON.stringify({title:$('#checklistTitle').value})});closeModal();await loadCoupleSpace();toast('Пункт добавлен')}catch(err){toast(err.message)}finally{setBusy(btn,false)}};
}
$('#addMemory')?.addEventListener('click',openMemoryForm);
$('#setRelationshipDate')?.addEventListener('click',openRelationshipDateForm);
$('#openStoryBook')?.addEventListener('click',openStoryBook);
$('#recapPrev')?.addEventListener('click',()=>{const d=state.recapMonth||new Date();state.recapMonth=new Date(d.getFullYear(),d.getMonth()-1,1);renderMonthlyRecap()});
$('#recapNext')?.addEventListener('click',()=>{const d=state.recapMonth||new Date(),next=new Date(d.getFullYear(),d.getMonth()+1,1),now=new Date();if(next<=new Date(now.getFullYear(),now.getMonth(),1)){state.recapMonth=next;renderMonthlyRecap()}});
$('#openMonthlyRecap')?.addEventListener('click',openMonthlyRecap);
$('#annualRecapPrev')?.addEventListener('click',()=>{state.recapYear=(Number(state.recapYear)||new Date().getFullYear())-1;renderYearlyRecap()});
$('#annualRecapNext')?.addEventListener('click',()=>{const next=(Number(state.recapYear)||new Date().getFullYear())+1;if(next<=new Date().getFullYear()){state.recapYear=next;renderYearlyRecap()}});
$('#openYearlyRecap')?.addEventListener('click',openYearlyRecap);
$('#addImportantDate')?.addEventListener('click',openImportantDateForm);
$('#addPoll')?.addEventListener('click',openPollForm);
$('#addChecklistItem')?.addEventListener('click',openChecklistForm);
$('#surprisePlan')?.addEventListener('click',()=>{const moods=['romantic','active','calm'];$('#budget').value='any';$('#mood').value=moods[Math.floor(Math.random()*moods.length)];$('#makePlan').click()});
$('#homeEvening')?.addEventListener('click',openHomeEvening);
document.addEventListener('click',async e=>{
 const repeatMemory=e.target.closest('[data-memory-repeat]');if(repeatMemory){const memory=(state.memories||[]).find(x=>String(x.id)===repeatMemory.dataset.memoryRepeat);if(memory){const note=['Повторить наше воспоминание: '+memory.title,memory.place?'Место: '+memory.place:'',memory.comment?'Почему запомнилось: '+memory.comment:''].filter(Boolean).join('\n');openPlanForm('Повторить: '+memory.title,iso(nextOff()),note)}return}
 const repeatReview=e.target.closest('[data-review-repeat]');if(repeatReview){const review=(state.placeReviews||[]).find(x=>String(x.id)===repeatReview.dataset.reviewRepeat);if(review){const note=['Место, которое нам понравилось: '+review.name,[review.city,review.address].filter(Boolean).join(', '),review.comment?'Наш отзыв: '+review.comment:'','Оценка пары: '+review.rating+'/10'].filter(Boolean).join('\n');openPlanForm('Снова сходить: '+review.name,iso(nextOff()),note)}return}
 const wishMemory=e.target.closest('[data-wish-memory]');if(wishMemory){const wish=(state.wishItems||[]).find(x=>String(x.id)===wishMemory.dataset.wishMemory);const item=wish?.item||wish;if(wish&&wishProgress(item)>=100&&!item?.memoryCreated)openMemoryForm(null,wish);return}
 const editMemory=e.target.closest('[data-memory-edit]');if(editMemory){const memory=(state.memories||[]).find(x=>String(x.id)===editMemory.dataset.memoryEdit);if(memory)openMemoryForm(memory);return}
 const editDate=e.target.closest('[data-date-edit]');if(editDate){const event=(state.importantDates||[]).find(x=>String(x.id)===editDate.dataset.dateEdit);if(event)openImportantDateForm(event);return}
 const delMemory=e.target.closest('[data-memory-delete]');if(delMemory){if(!confirm('Удалить это воспоминание у вас обоих?'))return;setBusy(delMemory,true);try{await api('/memories/'+delMemory.dataset.memoryDelete,{method:'DELETE'});await loadMemories();toast('Воспоминание удалено')}catch(err){toast(err.message)}finally{if(delMemory.isConnected)setBusy(delMemory,false)}return}
 const delDate=e.target.closest('[data-date-delete]');if(delDate){if(!confirm('Удалить эту важную дату?'))return;setBusy(delDate,true);try{await api('/important-dates/'+delDate.dataset.dateDelete,{method:'DELETE'});await loadCoupleSpace();toast('Дата удалена')}catch(err){toast(err.message)}finally{if(delDate.isConnected)setBusy(delDate,false)}return}
 const delPoll=e.target.closest('[data-poll-delete]');if(delPoll){if(!confirm('Закрыть этот опрос у вас обоих?'))return;setBusy(delPoll,true);try{await api('/polls/'+delPoll.dataset.pollDelete,{method:'DELETE'});await loadCoupleSpace();toast('Опрос закрыт')}catch(err){toast(err.message)}finally{if(delPoll.isConnected)setBusy(delPoll,false)}return}
 const vote=e.target.closest('[data-poll-vote]');if(vote){setBusy(vote,true);try{await api('/polls/'+vote.dataset.pollVote+'/vote',{method:'POST',body:JSON.stringify({option_index:Number(vote.dataset.option)})});await loadCoupleSpace();toast('Ваш выбор сохранён')}catch(err){toast(err.message)}finally{if(vote.isConnected)setBusy(vote,false)}return}
 const delCheck=e.target.closest('[data-checklist-delete]');if(delCheck){if(!confirm('Удалить пункт из общего списка?'))return;setBusy(delCheck,true);try{await api('/checklist/'+delCheck.dataset.checklistDelete,{method:'DELETE'});await loadCoupleSpace()}catch(err){toast(err.message)}finally{if(delCheck.isConnected)setBusy(delCheck,false)}}
});
document.addEventListener('change',async e=>{
 const check=e.target.closest('[data-checklist-toggle]');if(!check)return;const next=check.checked;setBusy(check,true);try{await api('/checklist/'+check.dataset.checklistToggle,{method:'PUT',body:JSON.stringify({completed:next})});await loadCoupleSpace()}catch(err){check.checked=!next;toast(err.message)}finally{if(check.isConnected)setBusy(check,false)}
});
function profile(){const mate=(state.pair?.members||[]).find(x=>x.tg_id!==state.me.tg_id);overlay('<span class="eyebrow">ВАШЕ ПРОСТРАНСТВО</span><h2>'+esc(state.pair?.city||'Пара')+'</h2><p>'+(mate?'Вместе с '+esc(mate.name||'партнёром'):'Пригласите второго человека, чтобы синхронизировать планы.')+'</p><div class="invite-panel"><small>ССЫЛКА-ПРИГЛАШЕНИЕ</small><strong id="inviteText">Загружаем…</strong><button class="outline-btn" id="copyInvite">Скопировать приглашение</button></div><form id="settingsForm" class="modal-form"><label>Город<input id="settingsCity" maxlength="80" value="'+esc(state.pair?.city||'')+'"></label><label>Первый день графика 2/2<input id="settingsStart" type="date" value="'+esc(state.pair?.start_date||iso(today()))+'"></label><button type="button" class="quiet-btn" id="updateSettingsLocation">Обновить местоположение</button><small class="admin-help">Геолокация не запрашивается автоматически. Нажмите кнопку, только если хотите обновить точку для погоды и поиска мест.</small><button class="primary-btn" type="submit">Сохранить настройки</button></form><label class="notify-setting"><input type="checkbox" id="notifyToggle" '+(Number(state.me?.notify??1)===1?'checked':'')+'><span><strong>Напоминания в Telegram</strong><small>Выходные, подтверждённые планы и важные даты</small></span></label>'+(state.isAdmin?'<button class="outline-btn admin-open-btn" id="openAdmin">Открыть панель администратора ↗</button>':'')+''+'<button class="quiet-btn" id="closeProfile">Закрыть</button>');applyAppTheme(document.documentElement.getAttribute('data-theme')||'light');if(state.isAdmin)$('#openAdmin').onclick=()=>openAdminPanel();let settingsCoords=null;$('#updateSettingsLocation').onclick=async()=>{const button=$('#updateSettingsLocation');setBusy(button,true);try{settingsCoords=await coords();if(settingsCoords)toast('Местоположение получено — сохраните настройки');else toast('Не удалось получить геолокацию. Проверьте разрешение браузера')}finally{setBusy(button,false)}};$('#notifyToggle').onchange=async e=>{const input=e.currentTarget,enabled=input.checked;input.disabled=true;try{await api('/notify/'+(enabled?'1':'0'),{method:'PUT'});state.me.notify=enabled?1:0;toast(enabled?'Напоминания включены':'Напоминания отключены')}catch(err){input.checked=!enabled;toast(err.message)}finally{input.disabled=false}};api('/invite').then(x=>{$('#inviteText').textContent=x.link;$('#copyInvite').onclick=()=>{navigator.clipboard?.writeText(x.link).then(()=>toast('Ссылка скопирована')).catch(()=>toast(x.link))}}).catch(e=>$('#inviteText').textContent=e.message);$('#settingsForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{const city=$('#settingsCity').value.trim(),sameCity=city.toLocaleLowerCase('ru')===(state.pair?.city||'').trim().toLocaleLowerCase('ru'),lat=settingsCoords?.lat??(sameCity?state.pair?.lat:null),lon=settingsCoords?.lon??(sameCity?state.pair?.lon:null);await api('/pair',{method:'PUT',body:JSON.stringify({city,start_date:$('#settingsStart').value,lat,lon})});closeModal();await boot();toast('Настройки обновлены')}catch(err){toast(err.message)}finally{setBusy(b,false)}};$('#closeProfile').onclick=closeModal}
$('#profileBtn').onclick=()=>state.me?profile():requireTelegram();
function openMoreNavigation(){
 overlay('<span class="eyebrow">НАШИ ВЫХОДНЫЕ</span><h2>Ещё разделы</h2><p class="more-nav-hint">Дополнительные возможности вашего общего пространства.</p><div class="more-nav-list"><button type="button" class="more-nav-option" data-more-target="couple-space"><span>∞</span><span><strong>Наше</strong><small>Важные даты, опросы и список сборов</small></span><b>→</b></button><button type="button" class="more-nav-option" data-more-target="notes-section"><span>◷</span><span><strong>Заметки</strong><small>Общие напоминания и дела</small></span><b>→</b></button><button type="button" class="more-nav-option" data-more-target="place-reviews-section"><span>★</span><span><strong>Оценки</strong><small>Места, которые вы посетили</small></span><b>→</b></button><button type="button" class="more-nav-option" data-more-target="wishmap-section"><span>♡</span><span><strong>Карта желаний</strong><small>Общие мечты и впечатления</small></span><b>→</b></button><button type="button" class="more-nav-option" data-more-target="recipes-section"><span>♨</span><span><strong>Рецепты</strong><small>Готовим из продуктов дома</small></span><b>→</b></button></div>');
 document.querySelectorAll('[data-more-target]').forEach(option=>option.onclick=()=>{const target=option.dataset.moreTarget;closeModal();document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.hasAttribute('data-more-menu')));document.getElementById(target)?.scrollIntoView({behavior:'smooth',block:'start'})});
}
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{if(b.hasAttribute('data-more-menu')){document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===b));openMoreNavigation();return}document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===b));document.getElementById(b.dataset.target)?.scrollIntoView({behavior:'smooth',block:'start'})});
document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.scroll)?.scrollIntoView({behavior:'smooth'}));

const wishKinds=[['wish','Желания'],['memory','Архив'],['place','Места'],['task','Задания'],['reward','Награды']];
let wishmapRequestId=0;
async function loadWishmap(){const requestId=++wishmapRequestId,items=await api('/wishmap');if(requestId!==wishmapRequestId)return state.wishItems;state.wishItems=(items||[]).map(row=>({...row,item:row.item&&typeof row.item==='object'?row.item:(()=>{try{return JSON.parse(row.description||'{}')}catch{return {}}})()}));renderWishmap();renderAchievements();renderVisited();return state.wishItems}
function wishDate(s){return s?parse(s).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):''}
function renderWishmap(){
 const root=$('#wishmapContent');if(!root)return;
 const kind=state.wishTab||'wish',items=(state.wishItems||[]).filter(x=>x.kind===kind);
 const labels={wish:'мечты',memory:'архивные записи',place:'места',task:'задания',reward:'награды'};
 root.innerHTML='<div class="wishmap-tabs">'+wishKinds.map(x=>'<button class="wishmap-tab '+(x[0]===kind?'active':'')+'" data-wish-tab="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>'+
 '<div class="wishmap-toolbar"><div><span class="eyebrow">ВАША ОБЩАЯ КОЛЛЕКЦИЯ</span><p>'+items.length+' '+labels[kind]+' · видно вам обоим</p></div><button class="wishmap-add" data-wish-add="'+kind+'">＋ Добавить</button></div>'+
 (items.length?'<div class="wishmap-list">'+items.map(x=>{
 const image=x.image_url?'<img class="wishmap-image" src="'+esc(x.image_url)+'" alt="" loading="lazy">':'';
 const meta=[x.category,wishDate(x.target_date)].filter(Boolean).join(' · ');
 const progress=Math.max(0,Math.min(100,Number(x.progress)||0));
 const status=x.kind==='reward'?(x.claimed?'Получено':'Награда за '+(x.cost||0)+' монет'):x.kind==='task'?(x.completed?'Выполнено':'Можно выполнить вместе'):x.kind==='wish'?(x.completed?'Исполнено':progress+'% выполнено'):meta;
 return '<article class="wishmap-card">'+image+'<div class="wishmap-card-body"><div class="wishmap-card-top"><strong>'+esc(x.title)+'</strong><button class="wishmap-delete" title="Удалить" data-wish-action="delete" data-id="'+x.id+'">×</button></div>'+(x.description?'<p>'+esc(x.description)+'</p>':'')+(meta&&x.kind!=='reward'&&x.kind!=='task'?'<small>'+esc(meta)+'</small>':'')+
 (x.kind==='wish'?'<div class="wishmap-progress"><span style="width:'+progress+'%"></span></div><div class="wishmap-progress-row"><small>'+status+'</small><div><button data-wish-action="step" data-id="'+x.id+'" data-progress="'+Math.min(100,progress+25)+'">+25%</button><button data-wish-action="complete" data-id="'+x.id+'">'+(x.completed?'Вернуть':'Исполнено')+'</button></div></div>':'')+
 (x.kind==='task'?'<div class="wishmap-actions"><button data-wish-action="task" data-id="'+x.id+'" data-completed="'+(x.completed?0:1)+'">'+(x.completed?'Вернуть задание':'Отметить выполненным')+'</button></div>':'')+
 (x.kind==='reward'?'<div class="wishmap-actions"><button data-wish-action="claim" data-id="'+x.id+'" data-claimed="'+(x.claimed?0:1)+'">'+(x.claimed?'Вернуть в список':'Мы это получили')+'</button></div>':'')+
 '</div></article>';
 }).join('')+'</div>':'<div class="wishmap-empty"><span>✧</span><strong>Пока здесь пусто</strong><p>Добавьте первые '+labels[kind]+', чтобы собирать вашу общую историю.</p></div>')
}
function openWishmapForm(kind){
 const titles={wish:'Новое желание',memory:'Новая запись в архив',place:'Новое место',task:'Новое задание',reward:'Новая награда'};
 const extra=kind==='reward'?'<label>Стоимость в монетах<input id="wmCost" type="number" min="0" max="1000000" value="50"></label>':'';
 const category=kind==='wish'||kind==='place'?'<label>Категория<input id="wmCategory" maxlength="60" placeholder="Например, путешествия, дом, романтика"></label>':'';
 const date=kind==='wish'||kind==='place'||kind==='memory'?'<label>Дата или срок<input id="wmDate" type="date"></label>':'';
 overlay('<span class="eyebrow">НАША КАРТА ЖЕЛАНИЙ</span><h2>'+titles[kind]+'</h2><form id="wishmapForm" class="modal-form"><label>Название<input id="wmTitle" required maxlength="120" placeholder="'+(kind==='wish'?'О чём мечтаете вместе?':'Название')+'"></label><label>Подробности<textarea id="wmDescription" rows="3" maxlength="1000" placeholder="Добавьте детали, чтобы не забыть"></textarea></label>'+category+date+'<label>Ссылка на фото (необязательно)<input id="wmImage" type="url" placeholder="https://…"></label>'+extra+'<button class="primary-btn" type="submit">Сохранить <span>↗</span></button></form><button class="quiet-btn" id="wmCancel">Отмена</button>');
 $('#wmCancel').onclick=closeModal;
 $('#wishmapForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{await api('/wishmap',{method:'POST',body:JSON.stringify({kind,title:$('#wmTitle').value,description:$('#wmDescription').value,category:$('#wmCategory')?.value||'',target_date:$('#wmDate')?.value||null,image_url:$('#wmImage').value,cost:Number($('#wmCost')?.value||0)})});closeModal();await loadWishmap();toast('Добавлено в вашу общую карту')}catch(err){toast(err.message)}finally{setBusy(b,false)}};
}
document.addEventListener('click',async e=>{
 const tab=e.target.closest('[data-wish-tab]');if(tab){state.wishTab=tab.dataset.wishTab;renderWishmap();return}
 const add=e.target.closest('[data-wish-add]');if(add){openWishmapForm(add.dataset.wishAdd);return}
 const action=e.target.closest('[data-wish-action]');if(!action||action.disabled)return;
 const id=action.dataset.id,act=action.dataset.wishAction;
 if(act==='delete'&&!confirm('Удалить эту запись у вас обоих?'))return;
 setBusy(action,true);
 try{
  if(act==='delete')await api('/wishmap/'+id,{method:'DELETE'});
  if(act==='step')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({progress:Number(action.dataset.progress)})});
  if(act==='complete')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({completed:action.closest('.wishmap-card').querySelector('[data-wish-action="complete"]').textContent==='Исполнено'})});
  if(act==='task')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({completed:action.dataset.completed==='1'})});
  if(act==='claim')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({claimed:action.dataset.claimed==='1'})});
  await loadWishmap();
 }catch(err){toast(err.message)}finally{if(action.isConnected)setBusy(action,false)}
});


function attachSectionCollapse(element){
 if(!element||element.dataset.collapseReady==='1')return;
 const isPlanner=element.classList.contains('planner-section');
 const heading=element.querySelector(isPlanner?':scope > .planner-top':':scope > .section-head');
 if(!heading)return;
 const button=document.createElement('button');
 button.type='button';
 button.className='section-collapse-toggle';
 button.innerHTML='<span class="collapse-label">Свернуть раздел</span><span class="collapse-symbol" aria-hidden="true">−</span>';
 button.setAttribute('aria-label','Свернуть раздел');
 button.title='Свернуть этот раздел';
 button.setAttribute('aria-expanded','true');
 heading.append(button);
 element.dataset.collapseReady='1';
 const key='nashi-section-v3-'+(element.id||element.className);
 const writeState=value=>{try{localStorage.setItem(key,value)}catch{}};
 const setOpen=(open,persist=true)=>{
  element.classList.toggle('is-collapsed',!open);
  button.setAttribute('aria-expanded',String(open));
  button.setAttribute('aria-label',(open?'Свернуть':'Развернуть')+' раздел');
  button.title=(open?'Свернуть':'Развернуть')+' этот раздел';
  button.querySelector('.collapse-label').textContent=open?'Свернуть раздел':'Развернуть раздел';
  button.querySelector('.collapse-symbol').textContent=open?'−':'+';
  if(persist)writeState(open?'open':'closed');
 };
 let saved=null;try{saved=localStorage.getItem(key)}catch{}
 setOpen(saved!=='closed',false);
 button.addEventListener('click',()=>setOpen(element.classList.contains('is-collapsed')));
}
function initCompactSections(){
 const root=document.querySelector('main');if(!root)return;
 const sections=[...root.querySelectorAll(':scope > section.section, :scope > section.planner-section')];
 sections.forEach(attachSectionCollapse);
 // Subsections inside the shared-space area have their own independent controls.
 ['pollsPanel','tripChecklistPanel'].forEach(id=>{
  const panel=document.getElementById(id),heading=panel?.querySelector('.couple-feature-head');
  if(!panel||!heading||panel.dataset.collapseReady==='1')return;
  const button=document.createElement('button');button.type='button';button.className='feature-collapse-toggle';
  button.innerHTML='<span class="collapse-label">Свернуть раздел</span><span class="collapse-symbol" aria-hidden="true">−</span>';
  button.setAttribute('aria-label','Свернуть подраздел');
  button.title='Свернуть этот подраздел';
  heading.append(button);panel.dataset.collapseReady='1';
  const key='nashi-feature-v3-'+id;
  const setOpen=(open,persist=true)=>{
   panel.classList.toggle('feature-collapsed',!open);
   button.setAttribute('aria-expanded',String(open));
   button.setAttribute('aria-label',(open?'Свернуть':'Развернуть')+' подраздел');
   button.title=(open?'Свернуть':'Развернуть')+' этот подраздел';
   button.querySelector('.collapse-label').textContent=open?'Свернуть раздел':'Развернуть раздел';
   button.querySelector('.collapse-symbol').textContent=open?'−':'+';
   if(persist){try{localStorage.setItem(key,open?'open':'closed')}catch{}}
  };
  let saved=null;try{saved=localStorage.getItem(key)}catch{}
  setOpen(saved!=='closed',false);
  button.addEventListener('click',()=>setOpen(panel.classList.contains('feature-collapsed')));
 });
 const details=document.querySelector('.important-dates-panel');
 if(details){
  let saved=null;try{saved=localStorage.getItem('nashi-important-dates-v3')}catch{}
  details.open=saved!=='closed';
  details.addEventListener('toggle',()=>{try{localStorage.setItem('nashi-important-dates-v3',details.open?'open':'closed')}catch{}});
 }
}
function dismissAppSplash(){const splash=document.getElementById('appSplash');if(!splash)return;splash.classList.add('is-leaving');setTimeout(()=>splash.remove(),480)}
async function boot(){if(window.Telegram?.WebApp){Telegram.WebApp.ready();Telegram.WebApp.expand();Telegram.WebApp.setHeaderColor?.('#f5f5f0');Telegram.WebApp.setBackgroundColor?.('#f5f5f0')}if(!state.initData){dismissAppSplash();requireTelegram();return}try{const data=await api('/me');state.me=data.user;state.pair=data.pair;restoreRelationshipDate(state.pair);renderRelationshipStory();try{state.adminConfig=await api('/admin/config');state.isAdmin=true}catch{state.adminConfig=null;state.isAdmin=false}if(!state.pair){const code=new URLSearchParams(location.search).get('join')||new URLSearchParams(location.hash.slice(1)).get('join');if(code){await api('/join/'+encodeURIComponent(code),{method:'POST'});history.replaceState({},'',location.pathname)}const fresh=await api('/me');state.me=fresh.user;state.pair=fresh.pair;restoreRelationshipDate(state.pair);renderRelationshipStory()}if(!state.pair){dismissAppSplash();onboarding();return}const mate=(state.pair.members||[]).find(x=>x.tg_id!==state.me.tg_id);$('.couple-label').textContent=mate?'ВМЕСТЕ':'ПРИГЛАСИТЕ';$('.avatar-one').textContent=(state.me.name||'Я').slice(0,1).toUpperCase();$('.avatar-two').textContent=mate?(mate.name||'').slice(0,1).toUpperCase():'+';$('#coupleStatus').disabled=false;state.month=new Date();state.selected=today();await loadCalendar();renderCalendar();renderNext();await Promise.all([loadWeather(),loadPlans(),loadNotes(),loadMemories(),loadWishmap(),loadCoupleSpace(),loadAssistantHistory()]);dismissAppSplash();}catch(e){dismissAppSplash();overlay('<span class="eyebrow">НЕ УДАЛОСЬ ПОДКЛЮЧИТЬСЯ</span><h2>Не получилось загрузить ваше пространство</h2><p>'+esc(e.message)+'</p><button class="primary-btn" id="retryBoot">Попробовать снова</button>');$('#retryBoot').onclick=()=>{closeModal();boot()}}}
function presenceAgo(ts){if(!ts)return'Ещё не заходил(а)';const diff=Math.max(0,Date.now()-Number(ts));if(diff<60000)return'Только что';if(diff<3600000)return Math.floor(diff/60000)+' мин. назад';const d=new Date(Number(ts));if(new Date().toDateString()===d.toDateString())return'Сегодня в '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' в '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}
function renderPresence(){const list=state.presence||[];const mine=String(state.me?.tg_id||'');const ordered=[...list].sort((a,b)=>String(a.tg_id)===mine?-1:String(b.tg_id)===mine?1:0);const person=(x)=>'<article class="presence-person"><span class="presence-avatar">'+esc((x?.name||'?').slice(0,1).toUpperCase())+'</span><div class="presence-copy"><strong>'+esc(x?.name||(String(x?.tg_id)===mine?'Вы':'Участник'))+(String(x?.tg_id)===mine?' (вы)':'')+'</strong><small class="'+(x?.online?'online':'offline')+'">'+(x?.online?'Сейчас в сети':x?.last_seen?'Был(а) в сети '+esc(presenceAgo(x.last_seen)):'Ещё не заходил(а)')+'</small></div><i class="presence-dot '+(x?.online?'online':'offline')+'"></i></article>';
const content=$('#presenceContent');if(content)content.innerHTML='<div class="presence-list">'+(ordered.length?ordered.map(person).join(''):'<p>Пока нет участников.</p>')+'</div><p class="presence-footnote">Статус обновляется автоматически, пока приложение открыто.</p>';}
let presenceRequest=null;
async function refreshPresence(){if(!state.pair||!state.initData)return;if(presenceRequest)return presenceRequest;presenceRequest=(async()=>{try{const data=await api('/presence');state.presence=data.members||[];const mine=String(state.me?.tg_id||'');const mate=state.presence.find(x=>String(x.tg_id)!==mine);$('.avatar-one')?.classList.toggle('is-online',!!state.presence.find(x=>String(x.tg_id)===mine)?.online);$('.avatar-two')?.classList.toggle('is-online',!!mate?.online);if(state.presenceOpen)renderPresence();}catch(e){if(state.presenceOpen){const c=$('#presenceContent');if(c)c.textContent='Не удалось обновить статусы. Попробуйте ещё раз.';}}finally{presenceRequest=null}})();return presenceRequest;}
async function openPresence(){if(!requireTelegram())return;state.presenceOpen=true;overlay('<span class="eyebrow">ВАШЕ ОБЩЕЕ ПРОСТРАНСТВО</span><h2>Кто сейчас в сети</h2><div id="presenceContent"><p>Проверяем статусы…</p></div><button class="quiet-btn" id="closePresence">Закрыть</button>');$('#closePresence').onclick=()=>{state.presenceOpen=false;closeModal()};await refreshPresence();}
$('#coupleStatus').onclick=openPresence;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.pair)refreshPresence()});
let presenceTimer=null;if(!presenceTimer)presenceTimer=setInterval(()=>{if(!document.hidden&&state.pair)refreshPresence()},15000);

let sharedSyncBusy=false;
async function syncSharedData(){
 if(!state.pair||!state.initData||sharedSyncBusy||document.hidden)return;
 sharedSyncBusy=true;
 try{
  const modal=$('#modal'),modalOpen=!!(modal&&!modal.hidden),plansFocused=!!$('#sharedPlans')?.contains(document.activeElement),spaceFocused=!!$('#couple-space')?.contains(document.activeElement);
  const jobs=[loadCalendar()];
  if(!modalOpen&&!plansFocused)jobs.push(loadPlans(),loadNotes());
  if(!modalOpen&&!spaceFocused)jobs.push(loadMemories(),loadCoupleSpace(),loadWishmap());
  await Promise.all(jobs);
  renderCalendar();renderNext();
 }catch(e){console.warn('Shared data sync failed',e)}
 finally{sharedSyncBusy=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.pair)syncSharedData()});
window.addEventListener('offline',()=>toast('Нет подключения к интернету. Проверьте сеть.'));
window.addEventListener('online',()=>{toast('Подключение восстановлено');if(state.pair){syncSharedData();loadWeather()}});
let sharedSyncTimer=null;
if(!sharedSyncTimer)sharedSyncTimer=setInterval(()=>syncSharedData(),20000);

initCompactSections();
boot();
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.data?.type!=='wishmap-height')return;const f=document.getElementById('wishmapFrame');if(f)f.style.height=Math.max(700,Math.min(6000,Number(e.data.height)||980))+'px'});
