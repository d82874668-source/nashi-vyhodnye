# Деплой на Cloudflare (один Worker: API + бот-webhook + cron + фронтенд)

Выполняйте на своём компьютере (нужны Node.js 18+ и бесплатный аккаунт Cloudflare).

1. `cd frontend && npm i && npm run build`
2. `cd ../worker && npm i && npx wrangler login`
3. `npx wrangler d1 create weekend-db`  → скопируйте `database_id` в `wrangler.toml`
4. `npx wrangler d1 migrations apply weekend-db --remote`
5. Секреты (токен вводится в запросе, в файлы не пишется):
   `npx wrangler secret put BOT_TOKEN`
   `npx wrangler secret put WEBHOOK_SECRET`  (любая случайная строка из латиницы/цифр, например 32 символа)
   по желанию: `npx wrangler secret put OPENAI_API_KEY`
6. `npx wrangler deploy`  → получите адрес `https://nashi-vyhodnye.<поддомен>.workers.dev`
7. Впишите этот адрес в `WEBAPP_URL` в `wrangler.toml`, снова `npx wrangler deploy`.
8. Подключите webhook (подставьте свои значения):
   `curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" -d "url=<АДРЕС>/tg" -d "secret_token=<WEBHOOK_SECRET>"`
9. В @BotFather: `/setmenubutton` → ваш бот → адрес Worker. Напишите боту /start.

Напоминания приходят по cron раз в сутки (05:00 UTC). Python-версия в `backend/` и `bot/` оставлена для локальной разработки.

## Автодеплой через GitHub Actions
После первого ручного деплоя (шаги 1-9) и коммита настоящего `database_id` в `worker/wrangler.toml`:
в репозитории Settings → Secrets and variables → Actions добавьте `CLOUDFLARE_API_TOKEN` (шаблон «Edit Cloudflare Workers» + право D1: Edit) и `CLOUDFLARE_ACCOUNT_ID`.
Дальше каждый push в `main` собирает фронтенд, применяет миграции и деплоит Worker. Секреты BOT_TOKEN и WEBHOOK_SECRET остаются в Cloudflare.
