const $=s=>document.querySelector(s);
const state={month:new Date(2026,10,1),selected:new Date(2026,10,30),overrides:JSON.parse(localStorage.getItem('nw_overrides')||'{}'),visited:JSON.parse(localStorage.getItem('nw_visited')||'[]'),category:'all',weather:null};
const cycleStart=new Date(2026,10,30);
const sameDay=(a,b)=>a.toDateString()===b.toDateString();
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function typeOf(d){const k=iso(d);if(state.overrides[k])return state.overrides[k];const diff=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-cycleStart)/86400000);return ((diff%4)+4)%4<2?'off':'work'}
function nextOff(){const d=new Date();for(let i=0;i<45;i++){const x=new Date(d);x.setDate(d.getDate()+i);if(typeOf(x)==='off')return x}return d}
function renderNext(){const d=nextOff();$('#nextDayTitle').textContent=d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});$('#nextDayText').textContent=sameDay(d,new Date())?'Сегодня у вас выходной. Самое время придумать что-нибудь приятное.':'До свободного дня можно спокойно подготовить планы.'}
function renderCalendar(){const y=state.month.getFullYear(),m=state.month.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7,total=new Date(y,m+1,0).getDate();$('#monthTitle').textContent=state.month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});const wrap=$('#calendarDays');wrap.innerHTML='';for(let i=0;i<offset;i++)wrap.append(document.createElement('span'));for(let n=1;n<=total;n++){const d=new Date(y,m,n),t=typeOf(d),b=document.createElement('button');b.className='day '+(t==='off'?'offday':t==='work'?'workday':'customday')+(sameDay(d,state.selected)?' selected':'')+(sameDay(d,new Date())?' today':'');b.innerHTML=n+'<small>'+(t==='off'?'отдых':t==='work'?'смена':'изменён')+'</small>';b.onclick=()=>{state.selected=d;renderCalendar()};wrap.append(b)}const t=typeOf(state.selected);$('#selectedDay').textContent=state.selected.toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'long'})+' · '+(t==='off'?'выходной':t==='work'?'рабочая смена':'день изменён вручную')}
$('#prevMonth').onclick=()=>{state.month.setMonth(state.month.getMonth()-1);renderCalendar()};
$('#nextMonth').onclick=()=>{state.month.setMonth(state.month.getMonth()+1);renderCalendar()};
$('#toggleDay').onclick=()=>{const k=iso(state.selected),cur=typeOf(state.selected);state.overrides[k]=cur==='off'?'work':cur==='work'?'off':'off';localStorage.setItem('nw_overrides',JSON.stringify(state.overrides));renderCalendar();renderNext()};
const ideas=[
['Боулинг','active','◉','Немного азарта и весёлое соревнование','mid'],
['Бильярд','active','◎','Неспешная игра вдвоём','low'],
['Караоке','active','♫','Спеть любимые песни','mid'],
['Кино','calm','▣','Вечер с хорошим фильмом','low'],
['SPA и хамам','relax','≈','Перезагрузиться и отдохнуть','high'],
['Ужин с видом','food','⌁','Красивый вечер и новые впечатления','high'],
['Кофейня','food','◌','Найти уютное новое место','low'],
['Прогулка у моря','outside','⌁','Если погода позволяет','low'],
['Картинг','active','↗','Добавить немного адреналина','mid'],
['Мастер-класс','calm','✳','Создать что-то вместе','mid'],
['Настольный теннис','active','⊕','Игра на двоих','low'],
['Парк и пикник','outside','⌖','Провести время на свежем воздухе','low']
];
function renderIdeas(){const list=ideas.filter(x=>state.category==='all'||x[1]===state.category);$('#ideas').innerHTML=list.map(x=>'<article class="idea"><div class="symbol">'+x[2]+'</div><div><strong>'+x[0]+'</strong><small>'+x[3]+'</small></div></article>').join('')}
$('#categories').onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;state.category=b.dataset.cat;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('active',x===b));renderIdeas()};
function weatherText(c){if(c===0)return'Ясно';if([1,2,3].includes(c))return'Переменная облачность';if([45,48].includes(c))return'Туман';if(c>=51&&c<=67)return'Дождь';if(c>=71&&c<=77)return'Снег';if(c>=80&&c<=82)return'Ливень';if(c>=95)return'Гроза';return'Облачно'}
async function weather(){const btn=$('#refreshWeather');btn.classList.add('loading');try{const url='https://api.open-meteo.com/v1/forecast?latitude=40.4093&longitude=49.8671&current=temperature_2m,precipitation,wind_speed_10m,weather_code&daily=precipitation_probability_max,temperature_2m_max&timezone=Asia%2FBaku&forecast_days=7';const r=await fetch(url);if(!r.ok)throw Error('weather');const j=await r.json(),c=j.current;state.weather={temp:Math.round(c.temperature_2m),rain:c.precipitation,wind:Math.round(c.wind_speed_10m),code:c.weather_code,forecast:j.daily};$('#temp').textContent=state.weather.temp+'°';$('#weatherDesc').textContent=weatherText(c.weather_code);$('#wind').textContent='Ветер '+state.weather.wind+' км/ч';$('#rain').textContent='Осадки '+state.weather.rain+' мм';$('#weatherIcon').textContent=c.weather_code===0?'☼':c.weather_code>=51?'⌁':'◌';$('#weatherCity').textContent='БАКУ';}catch(e){$('#weatherDesc').textContent='Прогноз временно недоступен'}finally{btn.classList.remove('loading')}}
$('#refreshWeather').onclick=weather;
function makePlan(){const mood=$('#mood').value,budget=$('#budget').value,off=typeOf(state.selected)==='off';let pool=ideas.filter(x=>(mood==='any'||(mood==='active'&&x[1]==='active')||(mood==='calm'&&['relax','calm','food'].includes(x[1]))||(mood==='romantic'&&['food','relax','outside'].includes(x[1])))&&(budget==='any'||(budget==='low'&&x[4]==='low')||(budget==='mid'&&['low','mid'].includes(x[4]))||(budget==='high'&&['mid','high'].includes(x[4]))));if(state.weather&&(state.weather.rain>0||state.weather.wind>25))pool=pool.filter(x=>x[1]!=='outside');if(!pool.length)pool=ideas.filter(x=>x[1]!=='outside');const picks=[...pool].sort(()=>Math.random()-.5).slice(0,3);$('#planResult').hidden=false;$('#planResult').innerHTML='<b>Варианты для вас двоих</b><br>'+picks.map((x,i)=>(i+1)+'. '+x[0]+' — '+x[3]).join('<br>')+'<br><br>'+(off?'Выбранный день подходит для совместных планов.':'В выбранный день стоит смена — можно сохранить идеи на выходной.')+'<br><small>Это идеи по категориям, не подтверждённые предложения заведений. Цены и наличие нужно уточнять.</small>'}
$('#makePlan').onclick=makePlan;
function renderVisited(){$('#visitedCount').textContent=state.visited.length+' мест';$('#visitedList').textContent=state.visited.length?state.visited.join(' · '):'Здесь будут ваши совместные открытия.'}
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===b));document.getElementById(b.dataset.target)?.scrollIntoView({behavior:'smooth',block:'start'})});
document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.scroll)?.scrollIntoView({behavior:'smooth'}));
if(window.Telegram?.WebApp){Telegram.WebApp.ready();Telegram.WebApp.expand();Telegram.WebApp.setHeaderColor?.('#f5f5f0');Telegram.WebApp.setBackgroundColor?.('#f5f5f0')}
renderCalendar();renderNext();renderIdeas();renderVisited();weather();