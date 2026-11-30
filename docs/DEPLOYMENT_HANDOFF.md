# Sushi Panda — подключение и передача

Состояние на 30 ноября 2026 года. Этот файл фиксирует проверенные привязки; паролей и служебных ключей в нём нет.

## Аккаунты и адреса

| Сервис | Проверенная привязка |
| --- | --- |
| GitHub | `crptxprt/sushipanda`, рабочая ветка `codex/unified-site`, черновик PR [#1](https://github.com/crptxprt/sushipanda/pull/1) |
| Vercel | аккаунт `sushipandars-2903`, команда `sushi-panda`, основной проект `sushipanda`, старый отдельный проект `sushipanda-catering` |
| Supabase | аккаунт `sushipanda.rs@gmail.com`, организация `Sushi Panda` (`zskyesymuytcwofqqkrw`), проект `sushipanda` (`aeflgdvcljqvtapaxsxs`), регион `eu-central-1` (Frankfurt) |
| Домен | `sushipanda.rs` в Vercel; DNS у Cloudflare. `/meni`, `/ketering`, `/admin` принадлежат одному сайту. |

Более ранний CLI-профиль Supabase был авторизован как `adso.baz@gmail.com` через GitHub `crptxprt`; в нём только организация `Asteroid Shiba`. Он **не используется** для Sushi Panda. Почта `sushipanda.rs@gmail.com` теперь отдельно зарегистрирована в Supabase и является владельцем новой организации.

## Что уже сделано

1. `vercel login --global-config /private/tmp/sushi-panda-vercel` подключил нужную команду. Путь в `/private/tmp` временный; после перезагрузки может потребоваться повторный вход. В проекте `sushipanda` созданы `SUPABASE_URL` и `SUPABASE_ANON_KEY` для Preview и Production. Служебного ключа в Vercel нет.
2. В Supabase создана отдельная организация и проект `aeflgdvcljqvtapaxsxs` с размером `nano`; платный план и платные дополнения не выбирались. Миграции из `supabase/migrations/` применены командой `supabase db push`. Схема включает `public.docs`, RLS, `public.admins`, `is_admin()`, `doc_update()`, Realtime и bucket `menu`.
3. `backend/scripts/import-db.mjs` загрузил 479 документов: `items` 129, `cats` 23, `ingredients` 138, `recipes` 133, `costs` 49, `sales` 2, `settings` 5. Закрытая выгрузка в `db-export/` исключена из Git и сборки.
4. Проверка живой базы с anon-ключом: видно 153 документа (`items` 129, `cats` 23, `settings/site` 1); `costs`, `recipes`, `ingredients`, `sales` — 0. Служебный ключ видит все 479. `is_admin()` для анонимного клиента возвращает `false`.
5. Supabase Auth настроен на `https://sushipanda.rs/admin`; публичная регистрация отключена. MFA TOTP и подтверждение почты сохранены включёнными. Повторный `supabase config push` показал, что Auth и Storage совпадают с `supabase/config.toml`.
6. Обе проверки Vercel для черновика PR проходят. Preview имеет статус `Ready`; защищён доступом команды Vercel. Существующий `sushipanda.rs` пока обслуживает старую production-ветку.

## Как повторить работу через CLI

```sh
# Войти в бизнес-аккаунт Supabase (браузер покажет код для CLI)
supabase login --name sushi-panda-business --no-browser
supabase link --project-ref aeflgdvcljqvtapaxsxs
supabase db push --linked --dry-run
supabase db push --linked
supabase projects api-keys --project-ref aeflgdvcljqvtapaxsxs

# Vercel: использовать отдельный профиль, чтобы не переключить другие проекты
vercel login --global-config /private/tmp/sushi-panda-vercel
vercel projects ls --scope sushi-panda --global-config /private/tmp/sushi-panda-vercel
vercel env ls --scope sushi-panda --global-config /private/tmp/sushi-panda-vercel
```

При повторном входе в Supabase используйте **бизнес-аккаунт** `sushipanda.rs@gmail.com`. Для `supabase db push` нужен пароль Postgres проекта; его нельзя класть в Git или handoff. Публичные URL и anon-ключ можно повторно взять через `supabase projects api-keys`; `service_role` хранить только в локальном окружении на время импорта. Новую выгрузку загружать командой `node backend/scripts/import-db.mjs --dry`, затем `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node backend/scripts/import-db.mjs`. Скрипт делает upsert по `(collection,id)`; перед повторным импортом сверить изменения в источнике.

## Что осталось для запуска

1. Владелец создаёт пользователя приложения `sushipanda.rs@gmail.com` в Supabase **Authentication → Users** и сам задаёт пароль. Затем добавить полученный `auth.users.id` в `public.admins`. Автоматическая проверка отклонила создание администратора со случайным паролем и немедленной выдачей доступа к закрытым данным; эту операцию нельзя обходить.
2. Запустить новую preview-сборку после настройки переменных окружения. Проверить `/`, `/meni`, QR-варианты `?grad=kg|kv|ja`, `/ketering`, `/admin`; проверить вход, правку цены и загрузку фото. Текущие preview-сборки были созданы до добавления Supabase-переменных.
3. После приёмки перевести production на `codex/unified-site` и проверить домен. Назначить `catering.sushipanda.rs` основному проекту и проверить 301 на `/ketering`; проверить `www` и старые маршруты. DNS Cloudflare пока не менялся.

Форма заявки на кейтеринг по решению владельца **не добавляется**: на странице остаются телефон и WhatsApp. Не публиковать `db-export/`, техкарты, зарплаты, расходы, служебный ключ, локальные `.env` и тестовые HTML-файлы.
