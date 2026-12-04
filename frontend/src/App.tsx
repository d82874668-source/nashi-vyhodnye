import { useEffect, useState, useCallback } from "react";
import { api, localISO } from "./api";
const RU: Record<string,string> = { bowling:"Боулинг", billiards:"Бильярд", cinema:"Кино", karaoke:"Караоке", karting:"Картинг", pc_club:"Компьютерный клуб", spa:"SPA и хамам", ice_rink:"Каток", restaurant:"Ресторан", cafe:"Кафе", paintball:"Пейнтбол", mini_golf:"Мини-гольф", water_park:"Аквапарк", park:"Парк", tennis:"Теннис", table_tennis:"Настольный теннис", pottery:"Гончарная мастерская", arcade:"Игровые автоматы" };
const TABS = ["Главная","Календарь","Места","Планы","Отзывы","Профиль"];
const card = "rounded-3xl bg-white/70 p-5 ring-1 ring-beige";
const btn = "rounded-full bg-sage px-5 py-2.5 text-sm font-medium text-white transition active:scale-95 disabled:opacity-50";
const ghost = "rounded-full bg-beige/70 px-4 py-2 text-sm text-graphite transition active:scale-95 disabled:opacity-50";
const D = (x: string) => new Date(x + "T00:00:00");
const ICONS = ["M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z","M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z","M5 4h14v17l-7-4-7 4z","M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"];

function useErr() { const [e, set] = useState(""); return [e, set, e && <p className="rounded-xl bg-terra/10 p-3 text-sm text-terra">{e}</p>] as const; }

function Setup({ done }: { done: () => void }) {
  const [start, setStart] = useState(localISO()); const [city, setCity] = useState("");
  const [lat, setLat] = useState(""); const [lon, setLon] = useState(""); const [code, setCode] = useState(new URLSearchParams(location.search).get("join") || "");
  const [err, setErr, E] = useErr();
  return <div className="space-y-3 p-4"><h1 className="font-display text-4xl font-medium">Наши выходные</h1>{E}
    <div className={card + " space-y-2"}><h2 className="font-medium">Создать пару</h2>
      <label className="block text-sm">Первый рабочий день цикла 2/2<input type="date" className="w-full rounded-xl border border-beige bg-white/80 p-3" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Город" value={city} onChange={e=>setCity(e.target.value)}/>
      <div className="flex gap-2"><input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Широта" value={lat} onChange={e=>setLat(e.target.value)}/><input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Долгота" value={lon} onChange={e=>setLon(e.target.value)}/></div>
      <button className={btn} onClick={()=>api("/pair","POST",{start_date:start,city,lat:lat?+lat:null,lon:lon?+lon:null}).then(done).catch(x=>setErr(x.message))}>Создать</button></div>
    <div className={card + " space-y-2"}><h2 className="font-medium">Принять приглашение</h2>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Код приглашения" value={code} onChange={e=>setCode(e.target.value)}/>
      <button className={btn} onClick={()=>api("/join/"+code,"POST").then(done).catch(x=>setErr(x.message))}>Присоединиться</button></div></div>;
}

function Home({ me, openReviews }: { me: any; openReviews: () => void }) {
  const [w, setW] = useState<any>(null); const [cal, setCal] = useState<any[]>([]); const [ai, setAi] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [err, setErr, E] = useErr();
  useEffect(() => { api("/weather").then(setW).catch(x=>setErr(x.message)); api(`/calendar?days=14&today=${localISO()}`).then(setCal).catch(x=>setErr(x.message)); }, []);
  const next = cal.find(d => d.status !== "work");
  const left = next ? Math.round((+D(next.day) - +D(cal[0].day)) / 864e5) : null;
  const head = left === null ? "Нет данных" : left === 0 ? "Сегодня выходной" : left === 1 ? "Выходные уже завтра" : `Выходные через ${left} ${left < 5 ? "дня" : "дней"}`;
  const ask = (mode: string) => { setBusy(true); setErr(""); api("/ai","POST",{mode}).then(setAi).catch(x=>setErr(x.message)).finally(()=>setBusy(false)); };
  return <div className="space-y-4 p-4">{E}
    <section className="rounded-[2rem] bg-graphite p-6 text-milk">
      <p className="text-sm text-milk/70">Привет, {me.user.name}</p>
      <h1 className="mt-1 font-display text-4xl leading-tight">{head}</h1>
      <div className="mt-6 flex gap-1.5 overflow-x-auto pb-1">{cal.slice(0,14).map((d,i)=><div key={d.day} style={{animationDelay:`${i*45}ms`}} className={`ribbon flex min-w-[2.7rem] flex-col items-center rounded-2xl py-2 text-xs ${d.status==="work"?"bg-white/10 text-milk/60":"bg-sage text-white"} ${i===0?"ring-2 ring-terra":""}`}><span>{D(d.day).toLocaleDateString("ru",{weekday:"short"})}</span><b className="text-base">{d.day.slice(8)}</b></div>)}</div>
    </section>
    {w && <section className={card}><div className="flex items-baseline gap-3"><span className="font-display text-5xl">{Math.round(w.current.temperature_2m)}°</span><span className="text-sm text-graphite/70">ветер {Math.round(w.current.wind_speed_10m)} км/ч</span></div>
      <div className="mt-4 flex gap-2 overflow-x-auto text-xs">{w.daily.time.map((t:string,i:number)=><div key={t} className="min-w-14 rounded-2xl bg-beige/60 p-2 text-center">{D(t).toLocaleDateString("ru",{weekday:"short"})}<br/><b className="text-sm">{Math.round(w.daily.temperature_2m_max[i])}°</b><br/>{w.daily.precipitation_probability_max[i] ?? "—"}%</div>)}</div></section>}
    <button onClick={openReviews} className={card + " flex w-full items-center justify-between text-left"}><span><b className="block">Оценки мест</b><span className="text-xs text-graphite/60">Сохраняйте отзывы и впечатления — Катюша учтёт их в советах</span></span><span className="ml-3 text-xl text-sage">→</span></button>
    <section className="space-y-2"><div className="grid grid-cols-2 gap-2"><button disabled={busy} className={btn} onClick={()=>ask("weekend")}>Идеальные выходные</button><button disabled={busy} className={btn + " !bg-terra"} onClick={()=>ask("surprise")}>Удиви нас</button></div>
      <div className="flex flex-wrap gap-2">{[["today","Чем займёмся сегодня?"],["weather_changed","Погода изменилась"],["new","Что-нибудь новое"]].map(([m,l])=><button key={m} disabled={busy} className={ghost} onClick={()=>ask(m)}>{l}</button>)}</div></section>
    {busy && <p className="text-sm text-graphite/70">Подбираю варианты…</p>}
    {ai && <section className={card + " space-y-2"}><p className="whitespace-pre-wrap leading-relaxed">{ai.text}</p>{ai.places.map((p:any)=><a key={p.map} href={p.map} target="_blank" className="block text-sm text-sage underline">{p.name}, {RU[p.category]}</a>)}</section>}</div>;
}

function Calendar() {
  const [cal, setCal] = useState<any[]>([]); const [err, setErr, E] = useErr();
  const load = useCallback(() => api(`/calendar?days=90&today=${localISO()}`).then(setCal).catch(x=>setErr(x.message)), []);
  useEffect(() => { load(); }, [load]);
  const col: any = { work: "bg-beige/60 text-graphite/50", rest: "bg-sage text-white", vacation: "bg-terra text-white" };
  const set = (day: string, status: string) => { const kinds = ["work","rest","vacation","reset"]; const k = kinds[(kinds.indexOf(status)+1) % 3]; api("/calendar/override","POST",{day,kind:k}).then(load).catch(x=>setErr(x.message)); };
  return <div className="space-y-3 p-4"><h1 className="font-display text-3xl font-medium">Календарь 2/2</h1>{E}<p className="text-xs">Нажмите на день: работа → выходной → отпуск.</p>
    <div className="grid grid-cols-7 gap-1">{cal.map(d=><button key={d.day} onClick={()=>set(d.day,d.status)} className={`rounded-2xl p-2 text-xs ${col[d.status]} ${d.day===cal[0]?.day?"ring-2 ring-terra":""}`}>{d.day.slice(8)}<br/>{d.status==="work"?"Работа":d.status==="rest"?"Отдых":"Отпуск"}</button>)}</div></div>;
}

function Places() {
  const [cats, setCats] = useState<string[]>([]); const [cat, setCat] = useState(""); const [items, setItems] = useState<any[]>([]); const [busy, setBusy] = useState(false); const [err, setErr, E] = useErr();
  useEffect(() => { api("/categories").then(setCats); }, []);
  const pick = (c: string) => { setCat(c); setBusy(true); setErr(""); api("/places?category="+c).then(setItems).catch(x=>{setItems([]);setErr(x.message)}).finally(()=>setBusy(false)); };
  return <div className="space-y-3 p-4"><h1 className="font-display text-3xl font-medium">Места</h1>{E}
    <div className="flex flex-wrap gap-2">{cats.map(c=><button key={c} onClick={()=>pick(c)} className={`rounded-full px-3 py-1 text-sm ${c===cat?"bg-graphite text-white":"bg-beige"}`}>{RU[c]}</button>)}</div>
    {busy && <p className="text-sm">Ищу…</p>}{!busy && cat && !items.length && !err && <p className="text-sm">Нет данных: в OpenStreetMap ничего не найдено рядом.</p>}
    {items.map((p,i)=><div key={i} className={card}><b>{p.name}</b><p className="text-sm">Адрес: {p.address}<br/>Часы: {p.hours}</p>
      <div className="mt-2 flex gap-3 text-sm"><a className="text-sage underline" target="_blank" href={p.map}>На карте</a>
      <button className="text-terra" onClick={()=>api("/favorites","POST",{title:p.name,category:p.category,lat:p.lat,lon:p.lon}).then(()=>alert("Добавлено в избранное")).catch(x=>setErr(x.message))}>В избранное</button></div></div>)}</div>;
}

function Plans() {
  const [plans, setPlans] = useState<any[]>([]); const [title, setTitle] = useState(""); const [day, setDay] = useState(localISO()); const [err, setErr, E] = useErr();
  const me = Number(localStorage.getItem("dev")); const load = useCallback(() => api("/plans").then(setPlans).catch(x=>setErr(x.message)), []);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  return <div className="space-y-3 p-4"><h1 className="font-display text-3xl font-medium">Наши планы</h1>{E}
    <div className={card + " space-y-2"}><input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Идея" value={title} onChange={e=>setTitle(e.target.value)}/><input type="date" className="w-full rounded-xl border border-beige bg-white/80 p-3" value={day} onChange={e=>setDay(e.target.value)}/>
      <button className={btn} disabled={!title} onClick={()=>api("/plans","POST",{day,title}).then(()=>{setTitle("");load();}).catch(x=>setErr(x.message))}>Предложить</button></div>
    {plans.map(p=><div key={p.id} className={card}><b>{p.title}</b> · {p.day}<p className="text-sm">{p.status==="confirmed"?"Подтверждено обоими":`Голосов: ${p.votes.length}/2`}</p>
      <div className="mt-2 flex gap-3 text-sm"><button className="text-sage" disabled={p.votes.includes(me)} onClick={()=>api(`/plans/${p.id}/vote`,"POST").then(load)}>Мне нравится</button><button className="text-terra" onClick={()=>api("/plans/"+p.id,"DELETE").then(load)}>Удалить</button></div></div>)}</div>;
}


function Reviews({ me }: { me: any }) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [review, setReview] = useState({ name:"", city:me.pair.city || "", address:"", rating:5, comment:"" });
  const [err, setErr, E] = useErr();
  const load = () => api("/place-reviews").then(setReviews).catch(x=>setErr(x.message));
  useEffect(() => { load(); }, []);
  const saveReview = () => api("/place-reviews","POST",review).then(()=>{setReview({...review,name:"",address:"",comment:""});load();}).catch(x=>setErr(x.message));
  return <div className="space-y-3 p-4"><h1 className="font-display text-3xl font-medium">Оценки мест</h1>{E}
    <div className={card + " space-y-2"}><p className="text-xs text-graphite/60">Общая шкала вашей пары от 1 до 10. Катюша будет учитывать отзывы в рекомендациях.</p>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Название места, например Высоцкий" value={review.name} onChange={e=>setReview({...review,name:e.target.value})}/>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Город" value={review.city} onChange={e=>setReview({...review,city:e.target.value})}/>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Адрес (необязательно)" value={review.address} onChange={e=>setReview({...review,address:e.target.value})}/>
      <div className="flex items-center gap-3"><label className="text-sm">Ваша оценка</label><select className="rounded-xl border border-beige bg-white/80 p-3" value={review.rating} onChange={e=>setReview({...review,rating:+e.target.value})}>{Array.from({length:10},(_,i)=>10-i).map(n=><option key={n} value={n}>{n}/10</option>)}</select></div>
      <textarea className="w-full rounded-xl border border-beige bg-white/80 p-3" rows={3} placeholder="Что понравилось или не понравилось: интерьер, меню, сервис…" value={review.comment} onChange={e=>setReview({...review,comment:e.target.value})}/>
      <button className={btn} disabled={!review.name.trim()} onClick={saveReview}>Сохранить оценку</button>
    </div>
    {reviews.length===0 ? <p className="px-1 text-sm text-graphite/60">Пока нет оценённых мест. Их также можно добавлять сообщением Катюше в Telegram.</p> : <div className="space-y-2">{reviews.map(r=><div key={r.id} className={card}><div className="flex items-start justify-between gap-2"><div><b>{r.name}</b><p className="text-xs text-graphite/60">{[r.city,r.address].filter(Boolean).join(" · ")}</p></div><span className={`rounded-full px-3 py-1 text-sm font-semibold ${r.rating<=6?"bg-terra/15 text-terra":r.rating>=9?"bg-sage/15 text-sage":"bg-beige text-graphite"}`}>{r.rating}/10</span></div>{r.comment && <p className="mt-2 whitespace-pre-wrap text-sm">{r.comment}</p>}<button className="mt-2 text-xs text-terra" onClick={()=>api("/place-reviews/"+r.id,"DELETE").then(load).catch(x=>setErr(x.message))}>Удалить оценку</button></div>)}</div>}
  </div>;
}

function Profile({ me, reload }: { me: any; reload: () => void }) {
  const [link, setLink] = useState("");
  const [mem, setMem] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [f, setF] = useState({ title:"", day:localISO(), rating:5, comment:"" });
  const [review, setReview] = useState({ name:"", city:me.pair.city || "", address:"", rating:5, comment:"" });
  const [err, setErr, E] = useErr();
  const load = () => Promise.all([api("/memories"),api("/place-reviews")]).then(([m,r])=>{setMem(m);setReviews(r);}).catch(x=>setErr(x.message));
  useEffect(() => { load(); }, []);
  const saveReview = () => api("/place-reviews","POST",review).then(()=>{setReview({...review,name:"",address:"",comment:""});load();}).catch(x=>setErr(x.message));
  return <div className="space-y-3 p-4"><h1 className="font-display text-3xl font-medium">Профиль</h1>{E}
    <div className={card}><p>{me.user.name}, в паре: {me.pair.members.length}/2</p>
      <button className={btn + " mt-2"} onClick={()=>api("/invite").then(r=>setLink(r.link)).catch(x=>setErr(x.message))}>Пригласить партнёра</button>{link && <p className="mt-2 break-all text-sm">{link}</p>}
      <div className="mt-3 flex gap-3 text-sm"><button className="text-sage" onClick={()=>api("/notify/1","PUT").then(()=>alert("Уведомления включены"))}>Включить уведомления</button><button className="text-terra" onClick={()=>api("/notify/0","PUT").then(()=>alert("Уведомления выключены"))}>Выключить</button></div></div>
    <div className={card + " space-y-2"}><h2 className="font-medium">Наши воспоминания</h2>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Где были" value={f.title} onChange={e=>setF({...f,title:e.target.value})}/>
      <div className="flex gap-2"><input type="date" className="rounded-xl border border-beige bg-white/80 p-3" value={f.day} onChange={e=>setF({...f,day:e.target.value})}/><select className="rounded-xl border border-beige bg-white/80 p-3" value={f.rating} onChange={e=>setF({...f,rating:+e.target.value})}>{[5,4,3,2,1].map(n=><option key={n}>{n}</option>)}</select></div>
      <input className="w-full rounded-xl border border-beige bg-white/80 p-3" placeholder="Комментарий" value={f.comment} onChange={e=>setF({...f,comment:e.target.value})}/>
      <button className={btn} disabled={!f.title} onClick={()=>api("/memories","POST",f).then(()=>{setF({...f,title:"",comment:""});load();}).catch(x=>setErr(x.message))}>Сохранить воспоминание</button>
      {mem.map(m=><article key={m.id} className="rounded-2xl bg-beige/50 p-3 text-sm"><div className="font-medium">{m.day} · {m.title} · {m.rating}/5</div>{m.comment && <p className="mt-1 whitespace-pre-wrap">{m.comment}</p>}{Array.isArray(m.attachments) && m.attachments.length>0 && <div className="mt-3 grid grid-cols-2 gap-2">{m.attachments.map((a:any)=><div key={a.id} className="overflow-hidden rounded-xl bg-white">{a.kind==="video" ? <video src={a.url} controls playsInline preload="metadata" className="aspect-square w-full object-cover"/> : <a href={a.url} target="_blank" rel="noreferrer"><img src={a.url} loading="lazy" className="aspect-square w-full object-cover" alt="Фото из воспоминания"/></a>}{a.caption && <p className="p-2 text-xs text-graphite/70">{a.caption}</p>}</div>)}</div>}</article>)}</div></div>;
}

export default function App() {
  const [tab, setTab] = useState(0); const [me, setMe] = useState<any>(null); const [err, setErr] = useState("");
  const load = useCallback(() => api("/me").then(setMe).catch(x=>setErr(x.message)), []);
  useEffect(() => { (window as any).Telegram?.WebApp?.ready(); load(); }, [load]);
  if (err) return <p className="p-4 text-terra">{err}</p>; if (!me) return <p className="p-4">Загрузка…</p>;
  if (!me.pair) return <Setup done={load} />;
  const V = [<Home me={me} openReviews={()=>setTab(4)}/>, <Calendar/>, <Places/>, <Plans/>, <Reviews me={me}/>, <Profile me={me} reload={load}/>][tab];
  return <div className="mx-auto max-w-md pb-24">{V}<nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md justify-around border-t border-beige bg-milk/95 px-2 pt-2 text-[11px] backdrop-blur" style={{paddingBottom:"calc(env(safe-area-inset-bottom) + 0.5rem)"}}>{TABS.map((t,i)=><button key={t} onClick={()=>setTab(i)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 ${i===tab?"font-semibold text-graphite":"text-graphite/50"}`}><span className={`rounded-full px-4 py-1 transition ${i===tab?"bg-beige":""}`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[i]}/></svg></span>{t}</button>)}</nav></div>;
}
