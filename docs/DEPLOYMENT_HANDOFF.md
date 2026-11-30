# Sushi Panda — подключение и передача

Состояние на 30 ноября 2026 года. Этот файл фиксирует проверенные привязки; паролей и служебных ключей в нём нет.

## Аккаунты и адреса

| Сервис | Проверенная привязка |
| --- | --- |
| GitHub | `crptxprt/sushipanda`, production-ветка `codex/sushipanda-pr-view` |
| Vercel | аккаунт `sushipandars-2903`, команда `sushi-panda`, основной проект `sushipanda`, старый отдельный проект `sushipanda-catering` |
| Supabase | аккаунт `sushipanda.rs@gmail.com`, организация `Sushi Panda` (`zskyesymuytcwofqqkrw`), проект `sushipanda` (`aeflgdvcljqvtapaxsxs`), регион `eu-central-1` (Frankfurt) |
| Домен | `sushipanda.rs`, `www.sushipanda.rs` и `catering.sushipanda.rs` привязаны к основному проекту Vercel; DNS у Cloudflare. `www` перенаправляет на основной домен с кодом 301 через настройку Project → Domains; поддомен кейтеринга перенаправляет на `/ketering`. |

Более ранний CLI-профиль Supabase был авторизован как `adso.baz@gmail.com` через GitHub `crptxprt`; в нём только организация `Asteroid Shiba`. Он **не используется** для Sushi Panda. Почта `sushipanda.rs@gmail.com` теперь отдельно зарегистрирована в Supabase и является владельцем новой организации.

## Что уже сделано

1. `vercel login --global-config /private/tmp/sushi-panda-vercel` подключил нужную команду. Путь в `/private/tmp` временный; после перезагрузки может потребоваться повторный вход. В проекте `sushipanda` созданы `SUPABASE_URL` и `SUPABASE_ANON_KEY` для Preview и Production. Служебного ключа в Vercel нет.
2. В Supabase создана отдельная организация и проект `aeflgdvcljqvtapaxsxs` с размером `nano`; платный план и платные дополнения не выбирались. Миграции из `supabase/migrations/` применены командой `supabase db push`. Схема включает `public.docs`, RLS, `public.admins`, `is_admin()`, `doc_update()`, Realtime и bucket `menu`.
3. `backend/scripts/import-db.mjs` загрузил 479 документов: `items` 129, `cats` 23, `ingredients` 138, `recipes` 133, `costs` 49, `sales` 2, `settings` 5. Закрытая выгрузка в `db-export/` исключена из Git и сборки.
4. Проверка живой базы с anon-ключом: видно 153 документа (`items` 129, `cats` 23, `settings/site` 1); `costs`, `recipes`, `ingredients`, `sales` — 0. Служебный ключ видит все 479. `is_admin()` для анонимного клиента возвращает `false`.
5. Supabase Auth настроен на `https://sushipanda.rs/admin`; публичная регистрация отключена. MFA TOTP и подтверждение почты сохранены включёнными. Повторный `supabase config push` показал, что Auth и Storage совпадают с `supabase/config.toml`.
6. PR #1 слит 30 ноября 2026 в production-ветку (`2899f1a`), PR #2 исправил редирект корня поддомена (`e4305d6`). Vercel Production имеет статус `Ready` и собирает `dist-unified` из `vercel.json`.
7. Живой `https://sushipanda.rs/`, `/meni`, QR-варианты `?grad=kg|kv|ja`, `/ketering`, `/admin` и `/config.js` отвечают 200. В `config.js` указан нужный проект Supabase, секретного ключа нет. `https://catering.sushipanda.rs/` и старые маршруты кейтеринга отвечают 308 на `https://sushipanda.rs/ketering`. Vercel подтвердил DNS поддомена как `configured_correctly`; менять Cloudflare не потребовалось.
8. Для аудита добавлены отдельные статические OG-картинки 1200×630 в `site/`, `robots.txt` и sitemap на три публичные страницы. Главная откладывает крупное фото кейтеринга до прокрутки, а картинки меню и кейтеринга получают `src` только при открытии разделов. На мобильной ширине 390 px зазор под словом PANDA измерен как 16 px. Настройка `www` сохранена на уровне домена Vercel, отдельно от `vercel.json`.

## Как повторить работу через CLI

```sh
# Выделить профиль бизнес-аккаунта (не использовать старый adso.baz)
export SUPABASE_HOME=/private/tmp/sushipanda-supabase-business
supabase login --name sushi-panda-business --no-browser
supabase projects list
supabase link --project-ref aeflgdvcljqvtapaxsxs
supabase db push --linked --dry-run
supabase db push --linked
supabase projects api-keys --project-ref aeflgdvcljqvtapaxsxs

# Vercel: использовать отдельный профиль, чтобы не переключить другие проекты
vercel login --global-config /private/tmp/sushi-panda-vercel
vercel projects ls --scope sushi-panda --global-config /private/tmp/sushi-panda-vercel
vercel env ls --scope sushi-panda --global-config /private/tmp/sushi-panda-vercel
vercel ls sushipanda --scope sushi-panda --global-config /private/tmp/sushi-panda-vercel
vercel domains verify catering.sushipanda.rs --scope sushi-panda --global-config /private/tmp/sushi-panda-vercel

# Проверки публичных адресов после выкладки
curl -s https://sushipanda.rs/meni | grep 'og:image'
curl -sSI https://www.sushipanda.rs/ | head -n 8
curl -s https://sushipanda.rs/robots.txt
curl -s https://sushipanda.rs/sitemap.xml
```

При повторном входе в Supabase используйте **бизнес-аккаунт** `sushipanda.rs@gmail.com`. Для `supabase db push` нужен пароль Postgres проекта из настроек Supabase; его нельзя класть в Git или handoff. `--profile sushi-panda-business` к `db push` не добавлять: используется `SUPABASE_HOME`. Публичные URL и anon-ключ можно повторно взять через `supabase projects api-keys`; `service_role` хранить только в локальном окружении на время импорта. Новую выгрузку загружать командой `node backend/scripts/import-db.mjs --dry`, затем `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node backend/scripts/import-db.mjs`. Скрипт делает upsert по `(collection,id)`; перед повторным импортом сверить изменения в источнике.

Git push использует аккаунт `crptxprt` из macOS Keychain. Во время выкладки сохранённые токены `gh` были недействительны, а активным значился другой аккаунт; перед новыми PR нужно выполнить `gh auth login -h github.com` под `crptxprt` либо явно использовать уже действующие учётные данные Git. Временные каталоги `/private/tmp/...` и их сессии могут исчезнуть после перезагрузки. Пароли и токены в этой документации не хранятся.

## Что осталось для запуска

1. Владелец создаёт пользователя приложения `sushipanda.rs@gmail.com` в Supabase **Authentication → Users** и сам задаёт пароль. Затем после его явного согласия добавить полученный `auth.users.id` в `public.admins`. Автоматическая проверка отклонила создание администратора со случайным неизвестным владельцу паролем и немедленной выдачей доступа к зарплатам, расходам, техкартам и продажам. Не обходить этот отказ.
2. После настройки пользователя проверить вход на `/admin`, чтение закрытых коллекций, правку цены и загрузку фото. Публичные страницы и RLS уже проверены.

Форма заявки на кейтеринг по решению владельца **не добавляется**: на странице остаются телефон и WhatsApp. Не публиковать `db-export/`, техкарты, зарплаты, расходы, служебный ключ, локальные `.env` и тестовые HTML-файлы.

Приложенный файл `/Users/alexandrugabara/Downloads/Tehnoloska_karta_Gyoze_Tempura_gambori_Pileci_ramen_Krasti_Krab.pages` не преобразован в записи базы: текущие 479 документов взяты из исходной выгрузки. Перед изменением техкарт из этого файла нужно извлечь и сверить рецептуры отдельно. Платный план или платные дополнения при создании Supabase-проекта не выбирались; фактические расходы следует контролировать в панелях Supabase и Vercel.
