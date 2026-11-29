import os, asyncio, sqlite3
from datetime import date, timedelta
from dotenv import load_dotenv
from aiogram import Bot, Dispatcher
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo, Message
load_dotenv("../.env"); load_dotenv()
bot = Bot(os.environ["BOT_TOKEN"]); dp = Dispatcher()

@dp.message(CommandStart())
async def start(m: Message):
    url = os.environ["WEBAPP_URL"]
    parts = (m.text or "").split(maxsplit=1)
    if len(parts) > 1: url += f"?join={parts[1]}"
    kb = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Открыть «Наши выходные»", web_app=WebAppInfo(url=url))]])
    await m.answer("Привет! Планируйте выходные вместе.", reply_markup=kb)

async def reminders():
    last = None
    while True:
        now = date.today()
        if last != now:
            c = sqlite3.connect(os.getenv("DB_PATH", "../backend/weekend.db")); c.row_factory = sqlite3.Row
            for p in c.execute("SELECT id,start_date FROM pairs"):
                s = date.fromisoformat(p["start_date"]); tm = now + timedelta(1)
                if (now - s).days % 4 < 2 and (tm - s).days % 4 >= 2:
                    for u in c.execute("SELECT tg_id FROM users WHERE pair_id=? AND notify=1", (p["id"],)):
                        try: await bot.send_message(u["tg_id"], "Завтра начинаются выходные: самое время выбрать план.")
                        except Exception: pass
            last = now
        await asyncio.sleep(3600)

async def main():
    asyncio.create_task(reminders()); await dp.start_polling(bot)
if __name__ == "__main__": asyncio.run(main())
