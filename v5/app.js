const appThemeOptions=[["light","Светлая"],["dark","Тёмная"],["romantic","Романтичная"],["sunset","Закат"],["mint","Мята"]];
function applyAppTheme(t){if(!appThemeOptions.some(x=>x[0]===t))t="light";document.documentElement.setAttribute("data-theme",t);try{localStorage.setItem("wm_theme",t)}catch(e){}const f=document.getElementById("wishmapFrame");try{if(f?.contentDocument?.documentElement)f.contentDocument.documentElement.setAttribute("data-theme",t)}catch(e){}document.querySelectorAll("[data-app-theme]").forEach(b=>{b.classList.toggle("active",b.dataset.appTheme===t);b.setAttribute("aria-pressed",String(b.dataset.appTheme===t))});const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=({light:"#f3f2ec",dark:"#302b3e",romantic:"#ffd3e4",sunset:"#ffe2d0",mint:"#d9f5ea"})[t];if(window.Telegram?.WebApp){try{Telegram.WebApp.setHeaderColor?.(({light:"#f3f2ec",dark:"#302b3e",romantic:"#ffd3e4",sunset:"#ffe2d0",mint:"#d9f5ea"})[t]);Telegram.WebApp.setBackgroundColor?.(({light:"#f3f2ec",dark:"#302b3e",romantic:"#ffd3e4",sunset:"#ffe2d0",mint:"#d9f5ea"})[t])}catch(e){}}}
try{applyAppTheme(localStorage.getItem("wm_theme")||"light")}catch(e){applyAppTheme("light")}
window.addEventListener("storage",e=>{if(e.key==="wm_theme"&&e.newValue)applyAppTheme(e.newValue)});
document.addEventListener("click",e=>{const toggle=e.target.closest("#themeToggle"),choice=e.target.closest("[data-app-theme]"),menu=document.getElementById("themeMenu");if(toggle){const open=menu.hidden;menu.hidden=!open;toggle.setAttribute("aria-expanded",String(open));return}if(choice){applyAppTheme(choice.dataset.appTheme);if(menu)menu.hidden=true;document.getElementById("themeToggle")?.setAttribute("aria-expanded","false");toast("Тема оформления изменена");return}if(menu&&!e.target.closest("#themeSwitcher")){menu.hidden=true;document.getElementById("themeToggle")?.setAttribute("aria-expanded","false")}});document.addEventListener("keydown",e=>{if(e.key==="Escape"){const m=document.getElementById("themeMenu");if(m)m.hidden=true;document.getElementById("themeToggle")?.setAttribute("aria-expanded","false")}});
const $=s=>document.querySelector(s);
const state={month:new Date(),selected:new Date(),calendar:[],me:null,pair:null,plans:[],weather:null,category:'all',isAdmin:false,adminConfig:null,wishItems:[],wishTab:'wish',presence:[],presenceOpen:false,notes:[],initData:window.Telegram?.WebApp?.initData||''};
const cycleStart=()=>state.pair?.start_date||'2026-11-28';
const wishFrame=document.getElementById('wishmapFrame');if(wishFrame)wishFrame.addEventListener('load',()=>applyAppTheme(document.documentElement.getAttribute('data-theme')||'light'));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>new Date(s+'T12:00:00');
const sameDay=(a,b)=>iso(a)===iso(b);
const today=()=>new Date();
const api=async(path,opts={})=>{const h={'Content-Type':'application/json','X-Init-Data':state.initData,...(opts.headers||{})};const r=await fetch('/api'+path,{...opts,headers:h});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.detail||'Не удалось выполнить запрос');return data};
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
function toast(t){let n=$('#toast');if(!n){n=document.createElement('div');n.id='toast';document.body.append(n)}n.textContent=t;n.classList.add('show');clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>n.classList.remove('show'),2800)}
function overlay(html){let o=$('#modal');if(!o){o=document.createElement('div');o.id='modal';o.className='modal-backdrop';document.body.append(o)}o.innerHTML='<div class="modal-card">'+html+'</div>';o.hidden=false;o.onclick=e=>{if(e.target===o)o.hidden=true};}
function closeModal(){$('#modal')?.setAttribute('hidden','')}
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
$('#weatherCity').textContent=esc(state.pair?.city||'Ваш город');
$('#weatherWeek').innerHTML=(d.time||[]).map((date,i)=>'<article class="forecast-day"><span class="forecast-date">'+weatherDayLabel(date,i)+'</span><span class="forecast-icon">'+weatherIcon(Number(d.weather_code?.[i]??3),true)+'</span><strong>'+weatherText(Number(d.weather_code?.[i]??3),true)+'</strong><span class="forecast-temp"><b>'+Math.round(d.temperature_2m_max?.[i]??0)+'°</b><i>'+Math.round(d.temperature_2m_min?.[i]??0)+'°</i></span><small>'+(Number(d.precipitation_probability_max?.[i]??0)>0?'Дождь: '+Math.round(d.precipitation_probability_max[i])+'%':'Без дождя')+'</small></article>').join('');
$('#weatherUpdated').textContent='Обновлено: '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
}

function coords(){return new Promise(resolve=>{if(!navigator.geolocation)return resolve(null);navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude}),()=>resolve(null),{enableHighAccuracy:false,timeout:7000,maximumAge:600000})})}
function onboarding(joinCode){overlay('<span class="eyebrow">НАЧНЁМ С ПРОСТОГО</span><h2>Создайте ваше общее пространство</h2><p>Укажите город и дату начала графика 2/2. Затем отправьте приглашение второй половинке.</p><form id="pairForm" class="modal-form"><label>Город<input id="pairCity" required maxlength="80" placeholder="Например, Баку"></label><label>Первый день графика — начало двух рабочих<input id="pairStart" type="date" required value="'+iso(today())+'"></label><button class="primary-btn" type="submit">Создать пространство <span>↗</span></button></form><button class="quiet-btn" id="locateBtn">Определить моё местоположение</button><p class="fine-print">Геолокация нужна, чтобы показывать погоду и реальные места рядом. Можно добавить её позже.</p>');$('#locateBtn').onclick=async()=>{const c=await coords();if(c){state.coords=c;toast('Местоположение определено')}else toast('Не удалось получить геолокацию — разрешите доступ в браузере')};$('#pairForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{const c=state.coords||await coords();await api('/pair',{method:'POST',body:JSON.stringify({city:$('#pairCity').value.trim(),start_date:$('#pairStart').value,lat:c?.lat??null,lon:c?.lon??null})});closeModal();await boot()}catch(err){toast(err.message)}finally{setBusy(b,false)}}}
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
 $('#nextDayText').textContent=best?'Ближайшее свободное окно: '+best.length+' '+(best.length<5?'дня':'дней')+' подряд. Можно планировать поездку или отдых.':sameDay(first,today())?'Сегодня у вас выходной. Самое время придумать что-нибудь приятное.':'Ближайший свободный день — хороший повод придумать что-нибудь приятное.';
}
function typeOf(d){const saved=state.calendar.find(x=>x.day===iso(d));if(saved)return saved.status;const start=parse(cycleStart());const diff=Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(start.getFullYear(),start.getMonth(),start.getDate()))/86400000);return ((diff%4)+4)%4<2?'work':'rest'}
function nextOff(){for(let i=0;i<90;i++){const x=new Date();x.setDate(x.getDate()+i);if(typeOf(x)==='rest'||typeOf(x)==='vacation')return x}return today()}
async function loadCalendar(){const first=new Date(state.month.getFullYear(),state.month.getMonth(),1);state.calendar=await api('/calendar?today='+iso(first)+'&days=120')}
function renderCalendarPlans(){
 const host=$('#calendarDayPlans');if(!host)return;
 const day=iso(state.selected),items=state.plans.filter(p=>p.day===day);
 if(!items.length){host.innerHTML='<div class="calendar-plans-empty"><span>На этот день общих планов пока нет</span><button type="button" class="calendar-add-plan" data-calendar-add>+ Добавить план</button></div>';return}
 host.innerHTML='<div class="calendar-plans-title">Планы на этот день <span>'+items.length+'</span></div>'+items.map(p=>{const votes=p.votes||[],mine=votes.some(x=>String(x)===String(state.me?.tg_id)),confirmed=votes.length>=2;return '<article class="calendar-plan-item"><div><strong>'+esc(p.title)+'</strong><small>'+(confirmed?'Подтверждён вами обоими':votes.length?'Ждёт решения второго':'Ждёт вашего выбора')+'</small></div><button type="button" class="calendar-plan-vote '+(mine?'is-voted':'')+'" data-calendar-vote="'+p.id+'">'+(mine?'Выбрано ✓':'Выбрать')+'</button></article>'}).join('')+'<button type="button" class="calendar-add-plan" data-calendar-add>+ Добавить ещё план</button>';
}
function renderFreeWindows(){
 const host=$('#freeWindows');if(!host)return;
 const start=new Date(today().getFullYear(),today().getMonth(),today().getDate()),windows=[];let run=[];
 for(let i=0;i<120;i++){
  const d=new Date(start);d.setDate(start.getDate()+i);const t=typeOf(d);
  if(t==='rest'||t==='vacation')run.push(new Date(d));
  else{if(run.length>=2)windows.push(run);run=[]}
 }
 if(run.length>=2)windows.push(run);
 const top=windows.slice(0,4);
 if(!top.length){host.innerHTML='<div class="free-windows-empty">Пока нет длинных выходных в ближайшие четыре месяца.</div>';return}
 host.innerHTML='<div class="free-windows-title"><span class="eyebrow">ИДЕИ ДЛЯ ПОЕЗДОК</span><strong>Ближайшие свободные дни</strong><small>Нашли периоды от двух дней подряд без смен.</small></div><div class="free-window-list">'+top.map(days=>{const first=days[0],last=days[days.length-1],range=first.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' — '+last.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}),count=days.length,word=count<5?'дня':'дней';return '<article class="free-window-card"><button type="button" class="free-window" data-free-day="'+iso(first)+'"><span><strong>'+range+'</strong><small>'+count+' '+word+' вместе</small></span><i>Открыть →</i></button><button type="button" class="free-window-plan" data-free-plan="'+iso(first)+'" data-free-last="'+iso(last)+'">Составить программу</button></article>'}).join('')+'</div>';
}
function renderMultiMonth(){
 const host=$('#multiMonth');if(!host)return;host.innerHTML='';
 const base=new Date(state.month.getFullYear(),state.month.getMonth(),1),weekdays=['П','В','С','Ч','П','С','В'];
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
   b.textContent=n;b.setAttribute('aria-label',d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})+' — '+(status==='rest'?'выходной':status==='work'?'смена':status==='vacation'?'отпуск':'по графику'));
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
  b.innerHTML='<span class="day-number">'+n+'</span><small>'+(t==='rest'?'отдых':t==='work'?'смена':t==='vacation'?'отпуск':'изменён')+'</small>';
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
$('#prevMonth').onclick=()=>changeMonth(-1);$('#nextMonth').onclick=()=>changeMonth(1);
$('#multiMonth').addEventListener('click',async e=>{const b=e.target.closest('[data-overview-day]');if(!b)return;const d=parse(b.dataset.overviewDay);state.month=new Date(d.getFullYear(),d.getMonth(),1);state.selected=d;try{await loadCalendar();renderCalendar()}catch(err){toast(err.message)}});
$('#freeWindows').addEventListener('click',async e=>{
 const plan=e.target.closest('[data-free-plan]');
 if(plan){openTripProgramForm(plan.dataset.freePlan,plan.dataset.freeLast);return}
 const open=e.target.closest('[data-free-day]');if(!open)return;const d=parse(open.dataset.freeDay);state.month=new Date(d.getFullYear(),d.getMonth(),1);state.selected=d;try{await loadCalendar();renderCalendar();$('#calendar')?.scrollIntoView({behavior:'smooth',block:'start'})}catch(err){toast(err.message)}
});$('#todayMonth').onclick=async()=>{state.month=new Date(today().getFullYear(),today().getMonth(),1);state.selected=today();try{await loadCalendar();renderCalendar()}catch(e){toast(e.message)}};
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
async function loadWeather(){const btn=$('#refreshWeather');if(btn)btn.classList.add('spinning');try{const w=await api('/weather');renderWeather(w)}catch(e){$('#weatherCondition').textContent='Не удалось загрузить прогноз';$('#weatherCondition').textContent='Проверьте местоположение и попробуйте ещё раз';$('#weatherUpdated').textContent='Погода временно недоступна'}finally{if(btn)btn.classList.remove('spinning')}}
$('#refreshWeather').onclick=()=>loadWeather();
let weatherRefreshTimer=null;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.pair)loadWeather()});if(!weatherRefreshTimer)weatherRefreshTimer=setInterval(()=>{if(!document.hidden&&state.pair)loadWeather()},30*60*1000);
async function makePlan(){if(!requireTelegram())return;const btn=$('#makePlan');setBusy(btn,true);$('#planResult').hidden=false;$('#planResult').textContent='Подбираем идеи с учётом погоды и мест рядом…';try{const result=await api('/ai',{method:'POST',body:JSON.stringify({mode:'weekend',budget:$('#budget').value,mood:$('#mood').value,today:iso(today())})});const places=(result.places||[]).slice(0,6);const categoryLabels={pc_club:'Компьютерный клуб',ice_rink:'Каток',quad_bikes:'Квадроциклы',zoo:'Зоопарк',aquarium:'Океанариум',ski_slope:'Горнолыжная трасса',ski_resort:'Горнолыжный курорт',horse_riding:'Конные прогулки',climbing:'Скалодром',ropes_course:'Верёвочный парк',trampoline_park:'Батутный центр',escape_room:'Квест',laser_tag:'Лазертаг',adventure_park:'Парк приключений',theme_park:'Парк аттракционов',museum:'Музей',indoor_playground:'Игровой центр',spa_center:'SPA-центр',sauna:'Сауна',bathhouse:'Баня и хамам',massage:'Массаж',bar:'Бар',pub:'Паб',nightclub:'Ночной клуб',wine_bar:'Винный бар',hookah_lounge:'Кальянная',brewery:'Пивоварня',restaurant:'Ресторан',cafe:'Кафе',park:'Парк',cinema:'Кинотеатр',bowling:'Боулинг',billiards:'Бильярд',karting:'Картинг'};$('#planResult').innerHTML='<b>Идеи для вас двоих</b><p>'+esc(result.text||'')+'</p>'+(result.dates?.length?'<p class="plan-weather-note">Свободные даты: '+esc(result.dates.map(x=>parse(x).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})).join(' и '))+'. '+(result.forecastAvailable?'Прогноз на эти даты учтён.':'Точный прогноз на эти даты пока недоступен — уличные активности не считаем проверенными.')+'</p>':'')+(places.length?'<div class="suggested-places">'+places.map((p,i)=>'<article class="suggested-place">'+(p.image_url?'<img class="suggested-place-image" src="'+esc(p.image_url)+'" alt="" loading="lazy">':'')+'<div class="suggested-place-main"><strong>'+esc(p.name)+'</strong><span class="place-category">'+esc(categoryLabels[p.category]||p.category||'Место для отдыха')+'</span><small>'+esc(p.address||'Адрес не указан')+'</small>'+(p.hours&&p.hours!=='Нет данных'?'<small>Часы работы: '+esc(p.hours)+'</small>':'')+'</div><div class="suggested-place-actions"><button type="button" class="map-chooser-btn" data-map="'+i+'">На карте ↗</button><button type="button" class="place-propose-btn" data-place="'+i+'">Предложить вдвоём</button></div></article>').join('')+'</div>':'<small class="plan-empty">Пока не нашлось мест с подтверждёнными данными. Попробуйте обновить подборку позже.</small>');$('#planResult').querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>openMapChooser(places[Number(b.dataset.map)]));$('#planResult').querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{const p=places[Number(b.dataset.place)];if(!p)return;openPlanForm(p.name,iso(nextOff()),'Место: '+p.name+'\nКатегория: '+(p.category||'не указана')+'\nАдрес: '+(p.address||'не указан')+'\nКарта: '+(p.map||''))})}catch(e){$('#planResult').textContent=e.message}finally{setBusy(btn,false)}}
$('#makePlan').onclick=makePlan;
function openTripProgramForm(startDay,endDay){
 if(!requireTelegram())return;
 const start=parse(startDay),end=parse(endDay),days=[];
 for(let d=new Date(start);d<=end&&days.length<14;d.setDate(d.getDate()+1))days.push(iso(d));
 const row=(day='')=>'<div class="trip-program-row"><label>Дата<input type="date" class="trip-program-date" required min="'+startDay+'" max="'+endDay+'" value="'+day+'"></label><label>Идея на этот день<input type="text" class="trip-program-title" required maxlength="120" placeholder="Например, прогулка у моря"></label><button type="button" class="trip-program-remove" aria-label="Убрать день">×</button></div>';
 overlay('<span class="eyebrow">СОВМЕСТНАЯ ПОЕЗДКА</span><h2>Программа на свободные дни</h2><p class="modal-hint">Добавьте идеи на разные даты. Каждый пункт станет отдельным общим планом — вы оба сможете его выбрать или обсудить.</p><form id="tripProgramForm" class="modal-form"><div id="tripProgramRows">'+row(days[0]||startDay)+'</div><button type="button" class="outline-btn" id="tripProgramAdd">+ Добавить день</button><label>Общие детали<textarea id="tripProgramNote" maxlength="1000" rows="2" placeholder="Город, бюджет, пожелания…"></textarea></label><button class="primary-btn" type="submit">Создать программу <span>↗</span></button></form><button class="quiet-btn" id="cancelPlan">Отмена</button>');
 $('#cancelPlan').onclick=closeModal;
 $('#tripProgramAdd').onclick=()=>{if($('#tripProgramRows').children.length>=14){toast('Можно добавить до 14 пунктов');return}$('#tripProgramRows').insertAdjacentHTML('beforeend',row(days[Math.min($('#tripProgramRows').children.length,days.length-1)]||startDay))};
 $('#tripProgramRows').onclick=e=>{const b=e.target.closest('.trip-program-remove');if(b&&$('#tripProgramRows').children.length>1)b.closest('.trip-program-row').remove()};
 $('#tripProgramForm').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,button=e.submitter,rows=[...form.querySelectorAll('.trip-program-row')].map(el=>({day:el.querySelector('.trip-program-date').value,title:el.querySelector('.trip-program-title').value.trim()})).filter(x=>x.title);if(!rows.length){toast('Добавьте хотя бы одну идею');return}const unique=new Set(rows.map(x=>x.day));if(unique.size!==rows.length){toast('Выберите разные даты для каждого пункта');return}if(rows.some(x=>x.day<startDay||x.day>endDay)){toast('Дата должна быть внутри свободного периода');return}setBusy(button,true);try{const note=$('#tripProgramNote').value.trim();for(const item of rows)await api('/plans',{method:'POST',body:JSON.stringify({title:item.title,day:item.day,note})});closeModal();await loadPlans();toast('Создано планов: '+rows.length+' — они доступны вам обоим')}catch(err){toast('Не все планы удалось создать: '+err.message);await loadPlans()}finally{setBusy(button,false)}};
}
function openPlanForm(title='',day=iso(nextOff()),note='',planId=null){if(!requireTelegram())return;const editing=planId!==null;overlay('<span class="eyebrow">ОБЩИЕ ПЛАНЫ</span><h2>'+(editing?'Редактировать план':'Предложить идею')+'</h2><form id="newPlanForm" class="modal-form"><label>Что хотите сделать<input id="newPlanTitle" required maxlength="120" value="'+esc(title)+'" placeholder="Например, вечер в кино"></label><label>Когда<input id="newPlanDay" type="date" required value="'+day+'"></label><label>Детали<textarea id="newPlanNote" maxlength="1000" rows="3" placeholder="Время, пожелания, детали…">'+esc(note)+'</textarea></label><button class="primary-btn" type="submit">'+(editing?'Сохранить изменения':'Отправить предложение')+' <span>↗</span></button></form><button class="quiet-btn" id="cancelPlan">Отмена</button>');$('#cancelPlan').onclick=closeModal;$('#newPlanForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{await api(editing?'/plans/'+planId:'/plans',{method:editing?'PUT':'POST',body:JSON.stringify({title:$('#newPlanTitle').value,day:$('#newPlanDay').value,note:$('#newPlanNote').value})});closeModal();await loadPlans();toast(editing?'План обновлён у вас обоих':'Предложение появилось у вас обоих')}catch(err){toast(err.message)}finally{setBusy(b,false)}}}
function localDateTimeValue(date=new Date()){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute}
function formatNoteDate(ts){return new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Baku',weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(Number(ts)*1000))}
function noteDateTimeValue(ts){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(Number(ts)*1000)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute}
async function loadNotes(){
 state.notes=await api('/notes');
 const list=$('#notesList');if(!list)return;
 list.innerHTML=state.notes.length?state.notes.map(n=>'<article class="note-item '+(n.completed?'is-complete':'')+'"><label class="note-check"><input type="checkbox" data-note-complete="'+n.id+'" '+(n.completed?'checked':'')+'><span></span></label><div class="note-copy"><strong>'+esc(n.title)+'</strong><small>'+esc(formatNoteDate(n.due_at))+(n.sent_at?' · Уведомление отправлено':' · Напоминание запланировано')+'</small></div><div class="note-actions"><button type="button" class="note-edit" data-note-edit="'+n.id+'" aria-label="Редактировать заметку">Изменить</button><button type="button" class="note-delete" data-note-delete="'+n.id+'" aria-label="Удалить заметку">×</button></div></article>').join(''):'<div class="empty-state">Пока нет заметок. Добавьте первое напоминание для вас двоих.</div>';
 list.querySelectorAll('[data-note-complete]').forEach(el=>el.onchange=async()=>{try{await api('/notes/'+el.dataset.noteComplete,{method:'PUT',body:JSON.stringify({completed:el.checked})});await loadNotes()}catch(e){toast(e.message)}});
 list.querySelectorAll('[data-note-edit]').forEach(el=>el.onclick=()=>{const n=state.notes.find(x=>String(x.id)===String(el.dataset.noteEdit));if(n)openNoteForm(n)});
 list.querySelectorAll('[data-note-delete]').forEach(el=>el.onclick=async()=>{if(!confirm('Удалить это напоминание у вас обоих?'))return;try{await api('/notes/'+el.dataset.noteDelete,{method:'DELETE'});await loadNotes();toast('Заметка удалена')}catch(e){toast(e.message)}});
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

async function money(value,currency){const n=Number(value)||0;try{return new Intl.NumberFormat('ru-RU',{style:'currency',currency,maximumFractionDigits:2}).format(n)}catch{return n.toFixed(2)+' '+currency}}
async function loadBudget(){state.budget=await api('/budget');renderBudget()}
function renderBudget(){
 let host=$('#tripBudget');if(!host){host=document.createElement('section');host.id='tripBudget';host.className='section trip-budget-section';$('#sharedPlans')?.after(host)}if(!host)return;
 const data=state.budget||{budget:null,currency:'AZN',expenses:[]},currency=data.currency||'AZN',expenses=data.expenses||[],spent=expenses.reduce((sum,x)=>sum+Number(x.amount||0),0),budget=data.budget===null?null:Number(data.budget),remaining=budget===null?null:budget-spent,pct=budget>0?Math.min(100,Math.max(0,spent/budget*100)):0;
 host.innerHTML='<div class="section-head"><div><span class="eyebrow">ОБЩИЕ ФИНАНСЫ</span><h2>Бюджет поездки</h2><p>Все расходы видны вам обоим.</p></div></div><div class="trip-budget-summary"><div><small>Потрачено</small><strong>'+money(spent,currency)+'</strong></div><div><small>'+(budget===null?'Бюджет не задан':'Остаток')+'</small><strong>'+ (remaining===null?'—':money(remaining,currency))+'</strong></div><div><small>Лимит</small><strong>'+(budget===null?'—':money(budget,currency))+'</strong></div></div>'+(budget!==null?'<div class="trip-budget-track"><span style="width:'+pct+'%"></span></div><small class="trip-budget-caption">'+(remaining<0?'Превышение бюджета на '+money(-remaining,currency):'Использовано '+Math.round(pct)+'% бюджета')+'</small>':'')+'<div class="trip-budget-actions"><button type="button" class="outline-btn" id="editTripBudget">'+(budget===null?'Задать бюджет':'Изменить бюджет')+'</button><button type="button" class="primary-btn" id="addTripExpense">+ Добавить расход</button></div><div class="trip-expense-list">'+(expenses.length?expenses.map(x=>'<article class="trip-expense"><div><strong>'+esc(x.title)+'</strong><small>'+esc(parse(x.day).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}))+' · '+esc(({transport:'Транспорт',food:'Еда',stay:'Жильё',tickets:'Билеты',shopping:'Покупки',other:'Другое'})[x.category]||'Другое')+'</small></div><strong>'+money(x.amount,currency)+'</strong><button type="button" data-expense-delete="'+x.id+'" aria-label="Удалить расход">×</button></article>').join(''):'<div class="empty-state">Пока нет расходов. Добавьте первый — и общий бюджет начнёт считаться.</div>')+'</div>';
 $('#editTripBudget').onclick=()=>openTripBudgetForm();
 $('#addTripExpense').onclick=()=>openExpenseForm();
 host.querySelectorAll('[data-expense-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Удалить этот расход у вас обоих?'))return;try{await api('/expenses/'+b.dataset.expenseDelete,{method:'DELETE'});await loadBudget();toast('Расход удалён')}catch(e){toast(e.message)}});
}
function openTripBudgetForm(){
 const d=state.budget||{budget:null,currency:'AZN'};
 overlay('<span class="eyebrow">ОБЩИЙ БЮДЖЕТ</span><h2>Лимит поездки</h2><form id="tripBudgetForm" class="modal-form"><label>Сумма<input id="tripBudgetAmount" type="number" min="0" max="100000000" step="0.01" value="'+(d.budget??'')+'" placeholder="Например, 500"></label><label>Валюта<select id="tripBudgetCurrency"><option value="AZN" '+(d.currency==='AZN'?'selected':'')+'>AZN — манат</option><option value="RUB" '+(d.currency==='RUB'?'selected':'')+'>RUB — рубль</option><option value="USD" '+(d.currency==='USD'?'selected':'')+'>USD — доллар</option><option value="EUR" '+(d.currency==='EUR'?'selected':'')+'>EUR — евро</option></select></label><button class="primary-btn" type="submit">Сохранить бюджет</button></form><button class="quiet-btn" id="cancelPlan">Отмена</button>');
 $('#cancelPlan').onclick=closeModal;
 $('#tripBudgetForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{const raw=$('#tripBudgetAmount').value;await api('/budget',{method:'PUT',body:JSON.stringify({amount:raw===''?null:Number(raw),currency:$('#tripBudgetCurrency').value})});closeModal();await loadBudget();toast('Общий бюджет обновлён')}catch(err){toast(err.message)}finally{setBusy(b,false)}};
}
function openExpenseForm(){
 const d=iso(today());
 overlay('<span class="eyebrow">ОБЩИЕ ФИНАНСЫ</span><h2>Добавить расход</h2><form id="tripExpenseForm" class="modal-form"><label>На что потратили<input id="expenseTitle" maxlength="120" required placeholder="Например, бензин или ужин"></label><label>Сумма<input id="expenseAmount" type="number" min="0.01" max="10000000" step="0.01" required placeholder="0.00"></label><label>Дата<input id="expenseDay" type="date" required value="'+d+'"></label><label>Категория<select id="expenseCategory"><option value="food">Еда</option><option value="transport">Транспорт</option><option value="stay">Жильё</option><option value="tickets">Билеты и развлечения</option><option value="shopping">Покупки</option><option value="other">Другое</option></select></label><button class="primary-btn" type="submit">Добавить расход</button></form><button class="quiet-btn" id="cancelPlan">Отмена</button>');
 $('#cancelPlan').onclick=closeModal;
 $('#tripExpenseForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{await api('/expenses',{method:'POST',body:JSON.stringify({title:$('#expenseTitle').value,amount:Number($('#expenseAmount').value),day:$('#expenseDay').value,category:$('#expenseCategory').value})});closeModal();await loadBudget();toast('Расход добавлен для вас обоих')}catch(err){toast(err.message)}finally{setBusy(b,false)}};
}
async function loadPlans(){state.plans=await api('/plans');let sec=$('#sharedPlans');if(!sec){sec=document.createElement('section');sec.id='sharedPlans';sec.className='section shared-plans';$('#planner').after(sec)}const members=state.pair?.members||[];const mate=members.find(x=>String(x.tg_id)!==String(state.me?.tg_id));const mineName=state.me?.name||'Вы';const mateName=mate?.name||'Вторая половинка';sec.innerHTML='<div class="section-head"><div><span class="eyebrow">ВАШИ ДОГОВОРЁННОСТИ</span><h2>Планы на двоих</h2><p>Каждый отмечает понравившиеся варианты. Когда выбрали оба — план подтверждён.</p></div></div><button class="outline-btn" id="addPlan">+ Новый план</button><div class="plan-list">'+(state.plans.length?state.plans.map(p=>{const votes=p.votes||[],mine=votes.some(x=>String(x)===String(state.me.tg_id)),mateVoted=mate&&votes.some(x=>String(x)===String(mate.tg_id)),confirmed=votes.length>=2;return '<article class="shared-plan"><div class="shared-plan-copy"><span class="eyebrow">'+esc(parse(p.day).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}))+'</span><strong>'+esc(p.title)+'</strong><small>'+esc(p.note||'Без дополнительных деталей')+'</small><div class="plan-voters"><span class="'+(mine?'voted':'')+'">'+(mine?'✓ ':'○ ')+esc(mineName)+'</span><span class="'+(mateVoted?'voted':'')+'">'+(mateVoted?'✓ ':'○ ')+esc(mateName)+'</span></div><small class="plan-status '+(confirmed?'confirmed':'')+'">'+(confirmed?'Выбрали оба — план подтверждён':votes.length?'Ждёт решения второго':'Пока никто не выбрал')+'</small></div><div class="plan-actions"><button type="button" class="plan-edit-btn" data-plan-edit="'+p.id+'">Редактировать</button><button type="button" class="plan-delete-btn" data-plan-delete="'+p.id+'">Удалить</button><button class="vote-btn '+(mine?'is-voted':'')+'" data-vote="'+p.id+'">'+(mine?'Отменить выбор':'Выбрать план')+'</button></div></article>'}).join(''):'<div class="empty-state">Пока нет общих планов. Добавьте первую идею — она появится у вас обоих.</div>')+'</div>';$('#addPlan').onclick=()=>openPlanForm();sec.querySelectorAll('[data-plan-edit]').forEach(b=>b.onclick=()=>{const p=state.plans.find(x=>String(x.id)===String(b.dataset.planEdit));if(p)openPlanForm(p.title,p.day,p.note||'',p.id)});sec.querySelectorAll('[data-plan-delete]').forEach(b=>b.onclick=async()=>{const p=state.plans.find(x=>String(x.id)===String(b.dataset.planDelete));if(!p||!confirm('Удалить план «'+p.title+'» у вас обоих?'))return;setBusy(b,true);try{await api('/plans/'+p.id,{method:'DELETE'});await loadPlans();toast('План удалён у вас обоих')}catch(e){toast(e.message)}finally{setBusy(b,false)}});sec.querySelectorAll('[data-vote]').forEach(b=>b.onclick=async()=>{setBusy(b,true);try{const result=await api('/plans/'+b.dataset.vote+'/vote',{method:'POST'});await loadPlans();toast(result.selected?(result.votes>=2?'Вы оба выбрали этот план':'Ваш выбор сохранён'):'Вы отменили свой выбор')}catch(e){toast(e.message)}finally{setBusy(b,false)}});if($('#calendarDays'))renderCalendar();renderBudget();}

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

function renderVisited(){const n=state.memories?.length||0;$('#visitedCount').textContent=n+' '+(n===1?'место':'мест');$('#visitedList').textContent=n?state.memories.map(x=>x.title).join(' · '):'Здесь будут ваши совместные открытия.'}
async function loadMemories(){try{state.memories=await api('/memories');renderVisited()}catch(e){console.warn(e)}}
function profile(){const mate=(state.pair?.members||[]).find(x=>x.tg_id!==state.me.tg_id);overlay('<span class="eyebrow">ВАШЕ ПРОСТРАНСТВО</span><h2>'+esc(state.pair?.city||'Пара')+'</h2><p>'+(mate?'Вместе с '+esc(mate.name||'партнёром'):'Пригласите второго человека, чтобы синхронизировать планы.')+'</p><div class="invite-panel"><small>ССЫЛКА-ПРИГЛАШЕНИЕ</small><strong id="inviteText">Загружаем…</strong><button class="outline-btn" id="copyInvite">Скопировать приглашение</button></div><form id="settingsForm" class="modal-form"><label>Город<input id="settingsCity" maxlength="80" value="'+esc(state.pair?.city||'')+'"></label><label>Первый день графика 2/2<input id="settingsStart" type="date" value="'+esc(state.pair?.start_date||iso(today()))+'"></label><button class="primary-btn" type="submit">Сохранить настройки</button></form>'+(state.isAdmin?'<button class="outline-btn admin-open-btn" id="openAdmin">Открыть панель администратора ↗</button>':'')+''+'<button class="quiet-btn" id="closeProfile">Закрыть</button>');applyAppTheme(document.documentElement.getAttribute('data-theme')||'light');if(state.isAdmin)$('#openAdmin').onclick=()=>openAdminPanel();api('/invite').then(x=>{$('#inviteText').textContent=x.link;$('#copyInvite').onclick=()=>{navigator.clipboard?.writeText(x.link).then(()=>toast('Ссылка скопирована')).catch(()=>toast(x.link))}}).catch(e=>$('#inviteText').textContent=e.message);$('#settingsForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;setBusy(b,true);try{const c=await coords();await api('/pair',{method:'PUT',body:JSON.stringify({city:$('#settingsCity').value,start_date:$('#settingsStart').value,lat:c?.lat??state.pair.lat,lon:c?.lon??state.pair.lon})});closeModal();await boot();toast('Настройки обновлены')}catch(err){toast(err.message)}finally{setBusy(b,false)}};$('#closeProfile').onclick=closeModal}
$('#profileBtn').onclick=()=>state.me?profile():requireTelegram();
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===b));document.getElementById(b.dataset.target)?.scrollIntoView({behavior:'smooth',block:'start'})});
document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.scroll)?.scrollIntoView({behavior:'smooth'}));

const wishKinds=[['wish','Желания'],['memory','Воспоминания'],['place','Места'],['task','Задания'],['reward','Награды']];
async function loadWishmap(){state.wishItems=await api('/wishmap');renderWishmap()}
function wishDate(s){return s?parse(s).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):''}
function renderWishmap(){
 const root=$('#wishmapContent');if(!root)return;
 const kind=state.wishTab||'wish',items=(state.wishItems||[]).filter(x=>x.kind===kind);
 const labels={wish:'мечты',memory:'воспоминания',place:'места',task:'задания',reward:'награды'};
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
 const titles={wish:'Новое желание',memory:'Новое воспоминание',place:'Новое место',task:'Новое задание',reward:'Новая награда'};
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
 const action=e.target.closest('[data-wish-action]');if(!action)return;
 const id=action.dataset.id,act=action.dataset.wishAction;
 try{
  if(act==='delete'){if(!confirm('Удалить эту запись у вас обоих?'))return;await api('/wishmap/'+id,{method:'DELETE'});}
  if(act==='step')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({progress:Number(action.dataset.progress)})});
  if(act==='complete')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({completed:action.closest('.wishmap-card').querySelector('[data-wish-action="complete"]').textContent==='Исполнено'})});
  if(act==='task')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({completed:action.dataset.completed==='1'})});
  if(act==='claim')await api('/wishmap/'+id,{method:'PUT',body:JSON.stringify({claimed:action.dataset.claimed==='1'})});
  await loadWishmap();
 }catch(err){toast(err.message)}
});

async function boot(){if(window.Telegram?.WebApp){Telegram.WebApp.ready();Telegram.WebApp.expand();Telegram.WebApp.setHeaderColor?.('#f5f5f0');Telegram.WebApp.setBackgroundColor?.('#f5f5f0')}if(!state.initData){requireTelegram();return}try{const data=await api('/me');state.me=data.user;state.pair=data.pair;try{state.adminConfig=await api('/admin/config');state.isAdmin=true}catch{state.adminConfig=null;state.isAdmin=false}if(!state.pair){const code=new URLSearchParams(location.search).get('join')||new URLSearchParams(location.hash.slice(1)).get('join');if(code){await api('/join/'+encodeURIComponent(code),{method:'POST'});history.replaceState({},'',location.pathname)}const fresh=await api('/me');state.me=fresh.user;state.pair=fresh.pair}if(!state.pair){onboarding();return}const mate=(state.pair.members||[]).find(x=>x.tg_id!==state.me.tg_id);$('.couple-label').textContent=mate?'ВМЕСТЕ':'ПРИГЛАСИТЕ';$('.avatar-one').textContent=(state.me.name||'Я').slice(0,1).toUpperCase();$('.avatar-two').textContent=mate?(mate.name||'').slice(0,1).toUpperCase():'+';$('#coupleStatus').disabled=false;state.month=new Date();state.selected=today();await loadCalendar();renderCalendar();renderNext();await Promise.all([loadWeather(),loadPlans(),loadNotes(),loadMemories(),loadBudget()]);}catch(e){overlay('<span class="eyebrow">НЕ УДАЛОСЬ ПОДКЛЮЧИТЬСЯ</span><h2>Не получилось загрузить ваше пространство</h2><p>'+esc(e.message)+'</p><button class="primary-btn" id="retryBoot">Попробовать снова</button>');$('#retryBoot').onclick=()=>{closeModal();boot()}}}
function presenceAgo(ts){if(!ts)return'Ещё не заходил(а)';const diff=Math.max(0,Date.now()-Number(ts));if(diff<60000)return'Только что';if(diff<3600000)return Math.floor(diff/60000)+' мин. назад';const d=new Date(Number(ts));if(new Date().toDateString()===d.toDateString())return'Сегодня в '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' в '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}
function renderPresence(){const list=state.presence||[];const mine=String(state.me?.tg_id||'');const mate=list.find(x=>String(x.tg_id)!==mine);const me=list.find(x=>String(x.tg_id)===mine);const person=(x,label)=>'<article class="presence-person"><span class="presence-avatar">'+esc((x?.name||label||'?').slice(0,1).toUpperCase())+'</span><div class="presence-copy"><strong>'+esc(x?.name||label)+'</strong><small class="'+(x?.online?'online':'offline')+'">'+(x?.online?'Сейчас в сети':x?.last_seen?'Был(а) в сети '+esc(presenceAgo(x.last_seen)):'Ещё не заходил(а)')+'</small></div><i class="presence-dot '+(x?.online?'online':'offline')+'"></i></article>';
const content=$('#presenceContent');if(content)content.innerHTML='<div class="presence-list">'+person(me,'Вы')+person(mate,'Вторая половинка')+'</div><p class="presence-footnote">Статус обновляется автоматически, пока приложение открыто.</p>';}
async function refreshPresence(){if(!state.pair||!state.initData)return;try{const data=await api('/presence');state.presence=data.members||[];const mine=String(state.me?.tg_id||'');const mate=state.presence.find(x=>String(x.tg_id)!==mine);$('.avatar-one')?.classList.toggle('is-online',!!state.presence.find(x=>String(x.tg_id)===mine)?.online);$('.avatar-two')?.classList.toggle('is-online',!!mate?.online);if(state.presenceOpen)renderPresence();}catch(e){if(state.presenceOpen){const c=$('#presenceContent');if(c)c.textContent='Не удалось обновить статусы. Попробуйте ещё раз.';}}}
async function openPresence(){if(!requireTelegram())return;state.presenceOpen=true;overlay('<span class="eyebrow">ВАШЕ ОБЩЕЕ ПРОСТРАНСТВО</span><h2>Кто сейчас в сети</h2><div id="presenceContent"><p>Проверяем статусы…</p></div><button class="quiet-btn" id="closePresence">Закрыть</button>');$('#closePresence').onclick=()=>{state.presenceOpen=false;closeModal()};await refreshPresence();}
$('#coupleStatus').onclick=openPresence;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.pair)refreshPresence()});
let presenceTimer=null;if(!presenceTimer)presenceTimer=setInterval(()=>{if(!document.hidden&&state.pair)refreshPresence()},15000);

let sharedSyncBusy=false;
async function syncSharedData(){
 if(!state.pair||!state.initData||sharedSyncBusy||document.hidden)return;
 sharedSyncBusy=true;
 try{
  const modal=$('#modal'),modalOpen=!!(modal&&!modal.hidden),plansFocused=!!$('#sharedPlans')?.contains(document.activeElement);
  const jobs=[loadCalendar()];
  if(!modalOpen&&!plansFocused)jobs.push(loadPlans(),loadNotes());
  await Promise.all(jobs);
  renderCalendar();renderNext();
 }catch(e){console.warn('Shared data sync failed',e)}
 finally{sharedSyncBusy=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.pair)syncSharedData()});
let sharedSyncTimer=null;
if(!sharedSyncTimer)sharedSyncTimer=setInterval(()=>syncSharedData(),20000);

boot();
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.data?.type!=='wishmap-height')return;const f=document.getElementById('wishmapFrame');if(f)f.style.height=Math.max(700,Math.min(6000,Number(e.data.height)||980))+'px'});
