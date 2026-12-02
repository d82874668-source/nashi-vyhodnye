# Наши выходные

Telegram Mini App для совместного планирования выходных.

## Production

- Приложение: https://nashi-vyhodnye.d82874668.workers.dev
- Telegram-бот: [@KatushaPlansBot](https://t.me/KatushaPlansBot)
- Репозиторий: https://github.com/d82874668-source/nashi-vyhodnye

## Актуальная архитектура

Продакшен работает на **Cloudflare Workers + D1**. Не запускайте старый Python-бот параллельно с Worker.

- Интерфейс приложения: `v5/index.html`, `v5/app.js`, `v5/theme.css`.
- Карта желаний: `v5/wishmap.html` (встраивается Worker-ом отдельно).
- Backend и Telegram webhook: `worker/src/index.ts`.
- Парсеры задач, предпочтений и отзывов: `worker/src/`.
- База данных: Cloudflare D1, binding `DB`.
- Миграции: `worker/migrations/`.
- Сборка встраиваемых ресурсов: `worker/scripts/build-assets.mjs`.
- Автопроверка и деплой: `.github/workflows/deploy.yml`.
- **Рабочая конфигурация продакшена:** `worker/wrangler.toml`. Корневой `wrangler.toml` — устаревший файл прототипа; не используйте его для публикации.

Telegram webhook принимает обновления по адресу `/tg` и проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`. Секреты `BOT_TOKEN`, `WEBHOOK_SECRET` и ключи AI-провайдеров хранятся в Cloudflare Worker Secrets — не добавляйте их в Git.

Планировщик Worker запускается каждую минуту по cron из `worker/wrangler.toml`. Он проверяет отложенные заметки и важные даты, отправляет ежедневную сводку в подключённые групповые чаты в **08:00 по времени Баку** (погода, новости города, праздники сегодня и завтра, сохранённые личные даты), а обычные напоминания о выходных — в **09:00**.

Личные годовщины, дни рождения и другие события для утренней сводки необходимо добавить в приложении в разделе «Важные даты». Сообщения из обычной переписки автоматически в этот календарь не переносятся.

## Проверки перед публикацией

Из папки `worker`:

```bash
npm ci
npm run build:assets
npm run check
npm test
npm run check:frontend
```

Workflow дополнительно проверяет зависимости через `npm audit`, применяет D1 migrations и публикует Worker. После изменений проверяйте статус [GitHub Actions](https://github.com/d82874668-source/nashi-vyhodnye/actions).

Для локального запуска Worker используйте `wrangler dev` из папки `worker` и локальные значения окружения в `.dev.vars`. Не копируйте production-секреты в репозиторий.

## Устаревший прототип

Папки `backend/`, `frontend/` и `bot/` содержат раннюю Python/FastAPI/React-версию проекта. Они не входят в текущую production-сборку. В частности, `bot/bot.py` использует отдельную SQLite-базу и не является работающим production-ботом. Не запускайте его как замену Cloudflare webhook без отдельной миграции и настройки.
