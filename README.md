# Наши выходные: Telegram Mini App

## Локальный запуск (без Telegram, DEV_MODE=1)
1. `cp .env.example .env`
2. Backend: `cd backend && python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt && cp ../.env . && uvicorn app.main:app --reload`
3. Frontend: `cd frontend && npm i && npm run dev` → http://localhost:5173
   В браузере пользователь определяется по случайному id в localStorage. Второй профиль: другое окно/режим инкогнито.
4. В профиле укажите координаты города (например широта/долготу) для погоды и мест.

## Telegram
1. @BotFather: бот уже создан; `BOT_TOKEN` → в `.env`, `DEV_MODE=0`.
2. Разверните frontend (`npm run build`, папка `dist` на Cloudflare Pages) и backend (любой хостинг с Python), проксируйте `/api` на backend, HTTPS обязателен.
3. `WEBAPP_URL` → адрес frontend. @BotFather → `/setmenubutton` с этим адресом.
4. Бот: `cd bot && pip install -r ../backend/requirements.txt && python bot.py` (рассылает напоминание накануне выходных).
Приглашение партнёру: профиль → «Пригласить партнёра» → ссылка вида t.me/бот?start=код.
