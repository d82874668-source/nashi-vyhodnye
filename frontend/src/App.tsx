import { useEffect, useState, useCallback } from "react";
import { api } from "./api";
const RU: Record<string,string> = { bowling:"Боулинг", billiards:"Бильярд", cinema:"Кино", karaoke:"Караоке", karting:"Картинг", pc_club:"Компьютерный клуб", spa:"SPA и хамам", ice_rink:"Каток", restaurant:"Ресторан", cafe:"Кафе", paintball:"Пейнтбол", mini_golf:"Мини-гольф", water_park:"Аквапарк", park:"Парк", tennis:"Теннис", table_tennis:"Настольный теннис", pottery:"Гончарная мастерская", arcade:"Игровые автоматы" };
const TABS = ["Главная","Календарь","Места","Планы","Профиль"];
const card = "rounded-2xl bg-white/80 p-4 shadow-sm";
const btn = "rounded-xl bg-sage px-4 py-2 text-white active:scale-95 transition disabled:opacity-50";

function useErr() { const [e, set] = useState(""); return [e, set, e && <p className="rounded-xl bg-terra/10 p-3 text-sm text-terra">{e}</p>] as const; }

function Setup({ done }: { done: () => void }) {
  const [start, setStart] = useState(new Date().toISOString().slice(0,10)); const [city, setCity] = useState("");
  const [lat, setLat] = useState(""); const [lon, setLon] = useState(""); const [code, setCode] = useState(new URLSearchParams(location.search).get("join") || "");
  const [err, setErr, E] = useErr();
  return <div className="space-y-3 p-4"><h1 className="text-2xl font-semibold">Наши выходные</h1>{E}
    <div className={card + " space-y-2"}><h2 className="font-medium">Создать пару</h2>
      <label className="block text-sm">Первый рабочий день цикла 2/2<input type="date" className="w-full rounded-lg border p-2" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <input className="w-full rounded-lg border p-2" placeholder="Город" value={city} onChange={e=>setCity(e.target.value)}/>
      <div className="flex gap-2"><input className="w-full rounded-lg border p-2" placeholder="Широта" value={lat} onChange={e=>setLat(e.target.value)}/><input className="w-full rounded-lg border p-2" placeholder="Долгота" value={lon} onChange={e=>setLon(e.target.value)}/></div>
      <button className={btn} onClick={()=>api("/pair","POST",{start_date:start,city,lat:lat?+lat:null,lon:lon?+lon:null}).then(done).catch(x=>setErr(x.message))}>Создать</button></div>
    <div className={card + " space-y-2"}><h2 className="font-medium">Принять приглашение</h2>
      <input className="w-full rounded-lg border p-2" placeholder="Код приглашения" value={code} onChange={e=>setCode(e.target.value)}/>
      <button className={btn} onClick={()=>api("/join/"+code,"POST").then(done).catch(x=>setErr(x.message))}>Присоединиться</button></div></div>;
}

function Home() {
  const [w, setW] = useState<any>(null); const [cal, setCal] = useState<any[]>([]); const [ai, setAi] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [err, setErr, E] = useErr();
  useEffect(() => { api("/weather").then(setW).catch(x=>setErr(x.message)); api("/calendar?days=14").then(setCal); }, []);
  const next = cal.find(d => d.status !== "work" && d.status !== undefined && d.status === "rest");
  const left = next ? Math.round((+new Date(next.day) - +new Date(new Date().toISOString().slice(0,10))) / 864e5) : null;
  const ask = (mode: string) => { setBusy(true); setErr(""); api("/ai","POST",{mode}).then(setAi).catch(x=>setErr(x.message)).finally(()=>setBusy(false)); };
  return <div className="space-y-3 p-4"><h1 className="text-2xl font-semibold">Привет</h1>{E}
    <div className={card}>{next ? <p>Ближайший выходной: <b>{next.day}</b>{left === 0 ? " (сегодня)" : ` (через ${left} дн.)`}</p> : <p>Нет данных</p>}</div>
    {w && <div className={card}><p>Сейчас {Math.round(w.current.temperature_2m)}°C, ветер {Math.round(w.current.wind_speed_10m)} км/ч</p>
      <div className="mt-2 flex gap-2 overflow-x-auto text-xs">{w.daily.time.map((t:string,i:number)=><div key={t} className="min-w-16 rounded-xl bg-beige p-2 text-center">{t.slice(5)}<br/>{Math.round(w.daily.temperature_2m_max[i])}°<br/>{w.daily.precipitation_probability_max[i] ?? "—"}%</div>)}</div></div>}
    <div className="flex flex-wrap gap-2">{[["today","Чем займёмся сегодня?"],["weekend","Идеальные выходные"],["surprise","Удиви нас"],["weather_changed","Погода изменилась"],["new","Что-нибудь новое"]].map(([m,l])=><button key={m} disabled={busy} className={btn} onClick={()=>ask(m)}>{l}</button>)}</div>
    {busy && <p className="text-sm">Думаю…</p>}
    {ai && <div className={card + " space-y-2"}><p className="whitespace-pre-wrap">{ai.text}</p>{ai.places.map((p:any)=><a key={p.map} href={p.map} target="_blank" className="block text-sm text-sage underline">{p.name} · {RU[p.category]}</a>)}</div>}</div>;
}

function Calendar() {
  const [cal, setCal] = useState<any[]>([]); const [err, setErr, E] = useErr();
  const load = useCallback(() => api("/calendar?days=90").then(setCal).catch(x=>setErr(x.message)), []);
  useEffect(() => { load(); }, [load]);
  const col: any = { work: "bg-graphite/10 text-graphite/60", rest: "bg-sage text-white", vacation: "bg-terra text-white" };
  const set = (day: string, status: string) => { const kinds = ["work","rest","vacation","reset"]; const k = kinds[(kinds.indexOf(status)+1) % 3]; api("/calendar/override","POST",{day,kind:k}).then(load).catch(x=>setErr(x.message)); };
  return <div className="space-y-3 p-4"><h1 className="text-xl font-semibold">Календарь 2/2</h1>{E}<p className="text-xs">Нажмите на день: работа → выходной → отпуск.</p>
    <div className="grid grid-cols-7 gap-1">{cal.map(d=><button key={d.day} onClick={()=>set(d.day,d.status)} className={`rounded-lg p-2 text-xs ${col[d.status]}`}>{d.day.slice(8)}<br/>{d.status==="work"?"Работа":d.status==="rest"?"Отдых":"Отпуск"}</button>)}</div></div>;
}

function Places() {
  const [cats, setCats] = useState<string[]>([]); const [cat, setCat] = useState(""); const [items, setItems] = useState<any[]>([]); const [busy, setBusy] = useState(false); const [err, setErr, E] = useErr();
  useEffect(() => { api("/categories").then(setCats); }, []);
  const pick = (c: string) => { setCat(c); setBusy(true); setErr(""); api("/places?category="+c).then(setItems).catch(x=>{setItems([]);setErr(x.message)}).finally(()=>setBusy(false)); };
  return <div className="space-y-3 p-4"><h1 className="text-xl font-semibold">Места</h1>{E}
    <div className="flex flex-wrap gap-2">{cats.map(c=><button key={c} onClick={()=>pick(c)} className={`rounded-full px-3 py-1 text-sm ${c===cat?"bg-graphite text-white":"bg-beige"}`}>{RU[c]}</button>)}</div>
    {busy && <p className="text-sm">Ищу…</p>}{!busy && cat && !items.length && !err && <p className="text-sm">Нет данных: в OpenStreetMap ничего не найдено рядом.</p>}
    {items.map((p,i)=><div key={i} className={card}><b>{p.name}</b><p className="text-sm">Адрес: {p.address}<br/>Часы: {p.hours}</p>
      <div className="mt-2 flex gap-3 text-sm"><a className="text-sage underline" target="_blank" href={p.map}>На карте</a>
      <button className="text-terra" onClick={()=>api("/favorites","POST",{title:p.name,category:p.category,lat:p.lat,lon:p.lon}).then(()=>alert("Добавлено в избранное")).catch(x=>setErr(x.message))}>В избранное</button></div></div>)}</div>;
}

function Plans() {
  const [plans, setPlans] = useState<any[]>([]); const [title, setTitle] = useState(""); const [day, setDay] = useState(new Date().toISOString().slice(0,10)); const [err, setErr, E] = useErr();
  const me = Number(localStorage.getItem("dev")); const load = useCallback(() => api("/plans").then(setPlans).catch(x=>setErr(x.message)), []);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  return <div className="space-y-3 p-4"><h1 className="text-xl font-semibold">Наши планы</h1>{E}
    <div className={card + " space-y-2"}><input className="w-full rounded-lg border p-2" placeholder="Идея" value={title} onChange={e=>setTitle(e.target.value)}/><input type="date" className="w-full rounded-lg border p-2" value={day} onChange={e=>setDay(e.target.value)}/>
      <button className={btn} disabled={!title} onClick={()=>api("/plans","POST",{day,title}).then(()=>{setTitle("");load();}).catch(x=>setErr(x.message))}>Предложить</button></div>
    {plans.map(p=><div key={p.id} className={card}><b>{p.title}</b> · {p.day}<p className="text-sm">{p.status==="confirmed"?"Подтверждено обоими":`Голосов: ${p.votes.length}/2`}</p>
      <div className="mt-2 flex gap-3 text-sm"><button className="text-sage" disabled={p.votes.includes(me)} onClick={()=>api(`/plans/${p.id}/vote`,"POST").then(load)}>Мне нравится</button><button className="text-terra" onClick={()=>api("/plans/"+p.id,"DELETE").then(load)}>Удалить</button></div></div>)}</div>;
}

function Profile({ me, reload }: { me: any; reload: () => void }) {
  const [link, setLink] = useState(""); const [mem, setMem] = useState<any[]>([]); const [f, setF] = useState({ title:"", day:new Date().toISOString().slice(0,10), rating:5, comment:"" }); const [err, setErr, E] = useErr();
  const load = () => api("/memories").then(setMem).catch(x=>setErr(x.message)); useEffect(() => { load(); }, []);
  return <div className="space-y-3 p-4"><h1 className="text-xl font-semibold">Профиль</h1>{E}
    <div className={card}><p>{me.user.name}, в паре: {me.pair.members.length}/2</p>
      <button className={btn + " mt-2"} onClick={()=>api("/invite").then(r=>setLink(r.link)).catch(x=>setErr(x.message))}>Пригласить партнёра</button>{link && <p className="mt-2 break-all text-sm">{link}</p>}
      <div className="mt-3 flex gap-3 text-sm"><button className="text-sage" onClick={()=>api("/notify/1","PUT").then(()=>alert("Уведомления включены"))}>Включить уведомления</button><button className="text-terra" onClick={()=>api("/notify/0","PUT").then(()=>alert("Уведомления выключены"))}>Выключить</button></div></div>
    <div className={card + " space-y-2"}><h2 className="font-medium">Наши воспоминания</h2>
      <input className="w-full rounded-lg border p-2" placeholder="Где были" value={f.title} onChange={e=>setF({...f,title:e.target.value})}/>
      <div className="flex gap-2"><input type="date" className="rounded-lg border p-2" value={f.day} onChange={e=>setF({...f,day:e.target.value})}/><select className="rounded-lg border p-2" value={f.rating} onChange={e=>setF({...f,rating:+e.target.value})}>{[5,4,3,2,1].map(n=><option key={n}>{n}</option>)}</select></div>
      <input className="w-full rounded-lg border p-2" placeholder="Комментарий" value={f.comment} onChange={e=>setF({...f,comment:e.target.value})}/>
      <button className={btn} disabled={!f.title} onClick={()=>api("/memories","POST",f).then(()=>{setF({...f,title:"",comment:""});load();}).catch(x=>setErr(x.message))}>Сохранить</button>
      {mem.map(m=><p key={m.id} className="text-sm">{m.day} · {m.title} · {m.rating}/5 {m.comment}</p>)}</div></div>;
}

export default function App() {
  const [tab, setTab] = useState(0); const [me, setMe] = useState<any>(null); const [err, setErr] = useState("");
  const load = useCallback(() => api("/me").then(setMe).catch(x=>setErr(x.message)), []);
  useEffect(() => { (window as any).Telegram?.WebApp?.ready(); load(); }, [load]);
  if (err) return <p className="p-4 text-terra">{err}</p>; if (!me) return <p className="p-4">Загрузка…</p>;
  if (!me.pair) return <Setup done={load} />;
  const V = [<Home/>, <Calendar/>, <Places/>, <Plans/>, <Profile me={me} reload={load}/>][tab];
  return <div className="mx-auto max-w-md pb-20">{V}<nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md justify-around border-t bg-milk/95 py-3 text-xs">{TABS.map((t,i)=><button key={t} onClick={()=>setTab(i)} className={i===tab?"font-semibold text-terra":""}>{t}</button>)}</nav></div>;
}
