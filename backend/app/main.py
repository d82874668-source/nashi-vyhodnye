import os, hmac, hashlib, json, sqlite3, secrets
from datetime import date, timedelta
from urllib.parse import parse_qsl
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Depends
from pydantic import BaseModel, Field

load_dotenv()
BOT_TOKEN = os.getenv("BOT_TOKEN", "")
DEV = os.getenv("DEV_MODE", "0") == "1"
DB = os.getenv("DB_PATH", "weekend.db")
app = FastAPI(title="Наши выходные")

def db():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row; return c

def init():
    c = db(); c.executescript("""
    CREATE TABLE IF NOT EXISTS pairs(id INTEGER PRIMARY KEY, code TEXT UNIQUE, start_date TEXT, city TEXT DEFAULT '', lat REAL, lon REAL);
    CREATE TABLE IF NOT EXISTS users(tg_id INTEGER PRIMARY KEY, name TEXT, pair_id INTEGER, notify INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS overrides(pair_id INTEGER, day TEXT, kind TEXT, PRIMARY KEY(pair_id, day));
    CREATE TABLE IF NOT EXISTS favorites(id INTEGER PRIMARY KEY, pair_id INTEGER, title TEXT, category TEXT, lat REAL, lon REAL);
    CREATE TABLE IF NOT EXISTS memories(id INTEGER PRIMARY KEY, pair_id INTEGER, title TEXT, day TEXT, rating INTEGER, comment TEXT);
    CREATE TABLE IF NOT EXISTS plans(id INTEGER PRIMARY KEY, pair_id INTEGER, day TEXT, title TEXT, note TEXT, author INTEGER, status TEXT DEFAULT 'proposed');
    CREATE TABLE IF NOT EXISTS votes(plan_id INTEGER, tg_id INTEGER, PRIMARY KEY(plan_id, tg_id));
    """); c.commit()
init()

def verify_init_data(raw: str) -> dict:
    data = dict(parse_qsl(raw, keep_blank_values=True))
    h = data.pop("hash", "")
    check = "\n".join(f"{k}={v}" for k, v in sorted(data.items()))
    secret = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(hmac.new(secret, check.encode(), hashlib.sha256).hexdigest(), h):
        raise HTTPException(401, "Неверная подпись Telegram")
    return json.loads(data["user"])

def me(x_init_data: str = Header(""), x_dev_user: str = Header("")):
    if BOT_TOKEN and x_init_data:
        u = verify_init_data(x_init_data)
    elif DEV and x_dev_user:
        u = {"id": int(x_dev_user), "first_name": f"Пользователь {x_dev_user}"}
    else:
        raise HTTPException(401, "Нужна авторизация через Telegram")
    c = db()
    c.execute("INSERT OR IGNORE INTO users(tg_id,name) VALUES(?,?)", (u["id"], u.get("first_name", "")))
    c.commit()
    return dict(c.execute("SELECT * FROM users WHERE tg_id=?", (u["id"],)).fetchone())

def pair_of(u):
    if not u["pair_id"]: raise HTTPException(409, "Сначала создайте пару или примите приглашение")
    return u["pair_id"]

class PairIn(BaseModel):
    start_date: str; city: str = ""; lat: float | None = None; lon: float | None = None

@app.get("/api/me")
def get_me(u=Depends(me)):
    p = None
    if u["pair_id"]:
        c = db(); p = dict(c.execute("SELECT * FROM pairs WHERE id=?", (u["pair_id"],)).fetchone())
        p["members"] = [dict(r) for r in c.execute("SELECT tg_id,name FROM users WHERE pair_id=?", (u["pair_id"],))]
    return {"user": u, "pair": p, "bot": os.getenv("BOT_USERNAME")}

@app.post("/api/pair")
def create_pair(b: PairIn, u=Depends(me)):
    date.fromisoformat(b.start_date)
    c = db(); cur = c.execute("INSERT INTO pairs(code,start_date,city,lat,lon) VALUES(?,?,?,?,?)",
        (secrets.token_urlsafe(6), b.start_date, b.city, b.lat, b.lon))
    c.execute("UPDATE users SET pair_id=? WHERE tg_id=?", (cur.lastrowid, u["tg_id"])); c.commit()
    return {"ok": True}

@app.put("/api/pair")
def update_pair(b: PairIn, u=Depends(me)):
    date.fromisoformat(b.start_date); pid = pair_of(u); c = db()
    c.execute("UPDATE pairs SET start_date=?,city=?,lat=?,lon=? WHERE id=?", (b.start_date, b.city, b.lat, b.lon, pid)); c.commit()
    return {"ok": True}

@app.get("/api/invite")
def invite(u=Depends(me)):
    c = db(); code = c.execute("SELECT code FROM pairs WHERE id=?", (pair_of(u),)).fetchone()["code"]
    return {"code": code, "link": f"https://t.me/{os.getenv('BOT_USERNAME')}?start={code}"}

@app.post("/api/join/{code}")
def join(code: str, u=Depends(me)):
    c = db(); p = c.execute("SELECT id FROM pairs WHERE code=?", (code,)).fetchone()
    if not p: raise HTTPException(404, "Приглашение не найдено")
    if c.execute("SELECT COUNT(*) n FROM users WHERE pair_id=?", (p["id"],)).fetchone()["n"] >= 2:
        raise HTTPException(409, "В паре уже двое")
    c.execute("UPDATE users SET pair_id=? WHERE tg_id=?", (p["id"], u["tg_id"])); c.commit()
    return {"ok": True}

class OverrideIn(BaseModel):
    day: str; kind: str = Field(pattern="^(work|rest|vacation|reset)$")

@app.get("/api/calendar")
def calendar(days: int = 120, u=Depends(me)):
    pid = pair_of(u); c = db()
    p = c.execute("SELECT start_date FROM pairs WHERE id=?", (pid,)).fetchone()
    ov = {r["day"]: r["kind"] for r in c.execute("SELECT day,kind FROM overrides WHERE pair_id=?", (pid,))}
    s, t = date.fromisoformat(p["start_date"]), date.today()
    def st(d): return ov.get(d.isoformat()) or ("work" if (d - s).days % 4 < 2 else "rest")
    return [{"day": (t + timedelta(i)).isoformat(), "status": st(t + timedelta(i))} for i in range(min(days, 400))]

@app.post("/api/calendar/override")
def override(b: OverrideIn, u=Depends(me)):
    date.fromisoformat(b.day); pid = pair_of(u); c = db()
    if b.kind == "reset": c.execute("DELETE FROM overrides WHERE pair_id=? AND day=?", (pid, b.day))
    else: c.execute("REPLACE INTO overrides VALUES(?,?,?)", (pid, b.day, b.kind))
    c.commit(); return {"ok": True}

async def fetch_weather(lat, lon):
    async with httpx.AsyncClient(timeout=15) as h:
        r = await h.get("https://api.open-meteo.com/v1/forecast", params={
            "latitude": lat, "longitude": lon, "timezone": "auto", "forecast_days": 7,
            "current": "temperature_2m,wind_speed_10m,precipitation",
            "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max"})
        r.raise_for_status(); return r.json()

def coords(u):
    p = db().execute("SELECT lat,lon FROM pairs WHERE id=?", (pair_of(u),)).fetchone()
    if p["lat"] is None: raise HTTPException(400, "Укажите координаты в профиле")
    return p["lat"], p["lon"]

@app.get("/api/weather")
async def weather(u=Depends(me)):
    try: return await fetch_weather(*coords(u))
    except httpx.HTTPError: raise HTTPException(502, "Open-Meteo недоступен, попробуйте позже")

def weather_mood(tmax, rain, wind):
    if wind is not None and wind >= 40: return "ветер", ["bowling", "cinema", "karaoke", "spa"]
    if rain is not None and rain >= 50: return "дождь", ["cinema", "billiards", "bowling", "karaoke", "pc_club"]
    if tmax is not None and tmax <= 5: return "холодно", ["spa", "restaurant", "pottery"]
    return "хорошо", ["park", "karting", "mini_golf", "cafe"]

CATS = {
 "bowling": '["leisure"="bowling_alley"]', "billiards": '["sport"="billiards"]', "cinema": '["amenity"="cinema"]',
 "karaoke": '["amenity"="karaoke_box"]', "karting": '["sport"="karting"]', "pc_club": '["leisure"="internet_cafe"]',
 "spa": '["leisure"="sauna"]', "ice_rink": '["leisure"="ice_rink"]', "restaurant": '["amenity"="restaurant"]',
 "cafe": '["amenity"="cafe"]', "paintball": '["sport"="paintball"]', "mini_golf": '["leisure"="miniature_golf"]',
 "water_park": '["leisure"="water_park"]', "park": '["leisure"="park"]', "tennis": '["sport"="tennis"]',
 "table_tennis": '["sport"="table_tennis"]', "pottery": '["craft"="pottery"]', "arcade": '["leisure"="amusement_arcade"]',
}

async def find_places(cat, lat, lon, radius=7000):
    if cat not in CATS: raise HTTPException(400, "Неизвестная категория")
    q = f'[out:json][timeout:25];nwr{CATS[cat]}(around:{radius},{lat},{lon});out center 30;'
    async with httpx.AsyncClient(timeout=30) as h:
        r = await h.post("https://overpass-api.de/api/interpreter", data={"data": q}); r.raise_for_status()
    out = []
    for e in r.json()["elements"]:
        t = e.get("tags", {}); la = e.get("lat") or e.get("center", {}).get("lat"); lo = e.get("lon") or e.get("center", {}).get("lon")
        if not t.get("name") or la is None: continue
        addr = " ".join(filter(None, [t.get("addr:street"), t.get("addr:housenumber")])) or "Нет данных"
        out.append({"name": t["name"], "address": addr, "lat": la, "lon": lo, "category": cat,
            "hours": t.get("opening_hours", "Нет данных"), "map": f"https://www.openstreetmap.org/{e['type']}/{e['id']}"})
    return out

@app.get("/api/categories")
def categories(): return list(CATS)

@app.get("/api/places")
async def places(category: str, u=Depends(me)):
    try: return await find_places(category, *coords(u))
    except httpx.HTTPError: raise HTTPException(502, "Overpass API недоступен, попробуйте позже")

class AiIn(BaseModel):
    mode: str = Field(pattern="^(today|weekend|surprise|weather_changed|new)$"); budget: str = "Нет данных"; interests: str = ""

@app.post("/api/ai")
async def ai(b: AiIn, u=Depends(me)):
    lat, lon = coords(u); c = db()
    try: w = await fetch_weather(lat, lon)
    except httpx.HTTPError: raise HTTPException(502, "Open-Meteo недоступен")
    d = w["daily"]
    mood, cats = weather_mood(d["temperature_2m_max"][0], d["precipitation_probability_max"][0], d["wind_speed_10m_max"][0])
    visited = [r["title"] for r in c.execute("SELECT title FROM memories WHERE pair_id=?", (u["pair_id"],))]
    found = []
    for cat in cats[:3]:
        try: found += (await find_places(cat, lat, lon))[:5]
        except Exception: pass
    if b.mode == "new": found = [x for x in found if x["name"] not in visited]
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        return {"source": "rules", "weather": mood, "places": found[:8],
                "text": f"Погода: {mood}. Подходящие категории: {', '.join(cats)}. Задайте OPENAI_API_KEY для развёрнутого плана."}
    ctx = {"режим": b.mode, "бюджет": b.budget, "интересы": b.interests, "посещено": visited,
           "погода": {k: d[k][:3] for k in d}, "реальные_места": [{k: x[k] for k in ("name", "address", "category", "hours")} for x in found]}
    sysm = "Ты планировщик свиданий. Отвечай по-русски. Используй ТОЛЬКО места из реальные_места. Цены, рейтинги и адреса не выдумывай: пиши «Нет данных»."
    async with httpx.AsyncClient(timeout=60) as h:
        r = await h.post(os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1") + "/chat/completions",
            headers={"Authorization": f"Bearer {key}"}, json={"model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            "messages": [{"role": "system", "content": sysm}, {"role": "user", "content": json.dumps(ctx, ensure_ascii=False)}]})
    if r.status_code != 200: raise HTTPException(502, "ИИ-провайдер вернул ошибку")
    return {"source": "llm", "weather": mood, "places": found[:8], "text": r.json()["choices"][0]["message"]["content"]}

class PlanIn(BaseModel):
    day: str; title: str = Field(min_length=1, max_length=120); note: str = Field("", max_length=1000)
class FavIn(BaseModel):
    title: str = Field(min_length=1, max_length=120); category: str = ""; lat: float | None = None; lon: float | None = None
class MemIn(BaseModel):
    title: str = Field(min_length=1, max_length=120); day: str; rating: int = Field(ge=1, le=5); comment: str = Field("", max_length=1000)

@app.get("/api/plans")
def plans(u=Depends(me)):
    c = db(); rows = c.execute("SELECT * FROM plans WHERE pair_id=? ORDER BY day", (pair_of(u),)).fetchall()
    return [{**dict(r), "votes": [v["tg_id"] for v in c.execute("SELECT tg_id FROM votes WHERE plan_id=?", (r["id"],))]} for r in rows]

@app.post("/api/plans")
def add_plan(b: PlanIn, u=Depends(me)):
    date.fromisoformat(b.day); c = db()
    c.execute("INSERT INTO plans(pair_id,day,title,note,author) VALUES(?,?,?,?,?)", (pair_of(u), b.day, b.title, b.note, u["tg_id"])); c.commit()
    return {"ok": True}

@app.post("/api/plans/{pid}/vote")
def vote(pid: int, u=Depends(me)):
    c = db()
    if not c.execute("SELECT 1 FROM plans WHERE id=? AND pair_id=?", (pid, pair_of(u))).fetchone(): raise HTTPException(404, "План не найден")
    c.execute("INSERT OR IGNORE INTO votes VALUES(?,?)", (pid, u["tg_id"]))
    n = c.execute("SELECT COUNT(*) n FROM votes WHERE plan_id=?", (pid,)).fetchone()["n"]
    if n >= 2: c.execute("UPDATE plans SET status='confirmed' WHERE id=?", (pid,))
    c.commit(); return {"votes": n}

@app.delete("/api/plans/{pid}")
def del_plan(pid: int, u=Depends(me)):
    c = db(); c.execute("DELETE FROM plans WHERE id=? AND pair_id=?", (pid, pair_of(u))); c.commit(); return {"ok": True}

@app.get("/api/favorites")
def favs(u=Depends(me)): return [dict(r) for r in db().execute("SELECT * FROM favorites WHERE pair_id=?", (pair_of(u),))]
@app.post("/api/favorites")
def add_fav(b: FavIn, u=Depends(me)):
    c = db(); c.execute("INSERT INTO favorites(pair_id,title,category,lat,lon) VALUES(?,?,?,?,?)", (pair_of(u), b.title, b.category, b.lat, b.lon)); c.commit(); return {"ok": True}

@app.get("/api/memories")
def mems(u=Depends(me)): return [dict(r) for r in db().execute("SELECT * FROM memories WHERE pair_id=? ORDER BY day DESC", (pair_of(u),))]
@app.post("/api/memories")
def add_mem(b: MemIn, u=Depends(me)):
    date.fromisoformat(b.day); c = db()
    c.execute("INSERT INTO memories(pair_id,title,day,rating,comment) VALUES(?,?,?,?,?)", (pair_of(u), b.title, b.day, b.rating, b.comment)); c.commit(); return {"ok": True}

@app.put("/api/notify/{on}")
def notify(on: int, u=Depends(me)):
    c = db(); c.execute("UPDATE users SET notify=? WHERE tg_id=?", (1 if on else 0, u["tg_id"])); c.commit(); return {"ok": True}
