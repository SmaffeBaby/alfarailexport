# Alfrail Export

Стартовый проект на основе стека `dev_check`. Интерфейс использует React 19, TypeScript, TanStack Router, TanStack Query, Tailwind CSS и Vite. В продакшен-сборке Nginx отдаёт статические файлы и проксирует `/api/` в Axum. Асинхронный API работает на Tokio, данные API можно кэшировать в Redis.

## Запуск в Docker

```sh
docker compose up -d --build --wait
```

Откройте [http://127.0.0.1:3010](http://127.0.0.1:3010). Публикуемый порт фронтенда, локальный порт Redis и TTL кэша можно задать в `.env` по примеру `.env.example`.

```sh
docker compose logs -f
docker compose stop
```

## Локальная разработка по HTTPS

```sh
npm run docker:dev
```

Откройте [https://192.168.10.162:3012/](https://192.168.10.162:3012/) или нажмите ссылку порта `3012` в строке `frontend-1` в Docker Desktop. Vite использует файлы из `src/`, `public/` и `index.html` на хосте. Если остановить сервис `dev`, тот же адрес будет открывать сборку Nginx из сервиса `web`. HTTP на этом порту перенаправляется на HTTPS. Адрес сетевого интерфейса и порт можно изменить в `.env` через `LAN_HOST` и `LAN_HTTPS_PORT`.

Caddy использует существующий сертификат Magnat Development CA из общего тома Docker `magnat-password_local-tls-data`, как и `dev_check`. Для проверки с другого компьютера можно выгрузить публичный корневой сертификат:

```sh
docker compose --profile lan cp tls:/data/caddy/pki/authorities/local/root.crt ./magnat-development-ca.crt
```

Если macOS требует настроить доверие, добавьте сертификат для SSL на IP проекта. macOS может запросить подтверждение. При изменении `LAN_HOST` укажите новый IP в команде.

```sh
security add-trusted-cert -r trustRoot -p ssl -s 192.168.10.162 \
  -k "$HOME/Library/Keychains/login.keychain-db" ./magnat-development-ca.crt
```

## Локальная разработка вне Docker

Понадобятся Node.js 24 (от 24.15), Rust и Docker. Установите зависимости и запустите Redis:

```sh
npm ci
docker compose up -d --wait redis
```

Запустите Axum и Vite в двух терминалах:

```sh
cargo run --locked --manifest-path backend/Cargo.toml
```

```sh
npm run dev
```

Vite проксирует `/api/` на `http://127.0.0.1:3011`. При необходимости поменяйте `DEV_API_URL` в `.env`. Axum читает из окружения процесса `API_ADDR` (по умолчанию `127.0.0.1:3011`), `REDIS_URL` (`redis://127.0.0.1:6380`) и `CACHE_TTL_SECONDS` (`300`, положительное целое число). По умолчанию эта команда использует те же порты интерфейса и Redis, что и полный запуск в Docker.

## API

| Метод и путь | Назначение |
| --- | --- |
| `GET /api/live` | Возвращает `204`, пока HTTP-сервер отвечает. |
| `GET /api/health` | Проверяет Redis. Возвращает `204` при доступном кэше и `503` при сбое. |
| `GET /api/info` | Возвращает имя и версию приложения, а также время формирования ответа в секундах Unix. Ответ хранится в Redis до истечения TTL. При сбое Redis API формирует ответ заново. |

## Релизы из GitHub

Push в `main` запускает [workflow Production](.github/workflows/production.yml). GitHub собирает образы фронтенда и API. Таймер `alfrailexport-release.timer` на продакшен-сервере раз в две минуты проверяет результат GitHub Actions и развёртывает проверенный коммит. Второй job подтверждает результат по SHA на публичном сайте и ответу `/api/health`.

Храните SQL-миграции в `supabase/migrations` с именами вида `20261214120000_add_table.sql`. Для следующих изменений схемы добавляйте новые файлы миграций. Перед применением сервер создаёт дамп в `/var/lib/alfrailexport-ci/backups`. Supabase CLI применяет миграции по порядку и сохраняет их историю в PostgreSQL. Если миграция завершилась ошибкой, приложение остаётся на предыдущих образах. После устранения причины повторите workflow через **Re-run all jobs**. Таймер выполняет одну попытку деплоя на запуск workflow. Проектируйте изменения схемы совместимыми с работающей версией приложения. Откат приложения возвращает старые образы. Уже применённые миграции требуют отдельного решения.

Рабочие файлы каждого релиза находятся в `.releases/<SHA>` внутри каталога проекта. Таймер, сервис и установочная копия скрипта находятся в `deploy/`. Изменения серверного скрипта вступают в силу после переустановки его в `/usr/local/sbin/alfrailexport-release`. Журнал деплоя доступен в терминале сервера.

```sh
sudo journalctl -u alfrailexport-release.service -n 100 --no-pager
systemctl list-timers alfrailexport-release.timer
```

## Supabase

Локальная конфигурация Supabase включает PostgreSQL 17 и Studio. Для запуска используется Docker и установленный через npm Supabase CLI.

```sh
npm run supabase:start
npm run supabase:status
npm run supabase:stop
```

Studio доступна по адресу [http://127.0.0.1:56423](http://127.0.0.1:56423). SQL-миграции добавляются в `supabase/migrations`. Стартовый API использует Redis и запускается независимо от Supabase.
