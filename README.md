# dehtoBot

Монорепозиторий проекта: Telegram-бот и веб-панель администратора.

```
bot/    Telegram-бот (TypeScript, Telegraf, MongoDB, Redis) + Express REST API
web/    Веб-панель администратора (React 19, CRA, TypeScript)
```

## bot/

Основное приложение. Помимо самого бота поднимает HTTP API
(`src/base/main/requests.ts`), которое использует `web/`.

```bash
cd bot && yarn install && cp .env.example .env
```

Заполнить `.env`, затем:

- `yarn dev` — запуск через ts-node
- `yarn build` — компиляция в `dist/`
- `yarn prod` — сборка и запуск
- `yarn lint` — ESLint

## web/

Панель администратора. Обращается к API бота, поэтому `bot/` должен быть
запущен (порт из `API_PORT`).

```bash
cd web && npm install
```

Адрес API берётся из `REACT_APP_API_URL` (`src/config.ts`). Для локальной
разработки переменную можно не задавать — значение по умолчанию
`http://127.0.0.1:4000`. Для остальных окружений:

```bash
cp .env.example .env
```

- `npm start` — dev-сервер
- `npm run build` — production-сборка в `build/`

## Секреты

`.env`, `config.env` и `credentials.json` не коммитятся — см. `.gitignore`.
Шаблоны переменных — `bot/.env.example` и `web/.env.example`.
