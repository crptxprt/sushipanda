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
5. Supabase Auth настроен на `https://sushipanda.rs/admin`; публичная регистрация отключена, вход по email включён, подтверждение почты включено. 30 ноября создан Auth-пользователь `sushipanda.rs@gmail.com` с паролем, заданным владельцем, и его UID добавлен в `public.admins`. Вход через форму живого `/admin` проверен в Safari: открылась панель с меню, расходами и расчётом маржи. Пароль и служебный ключ не сохранены в репозитории.
6. PR #1 слит 30 ноября 2026 в production-ветку (`2899f1a`), PR #2 исправил редирект корня поддомена (`e4305d6`). Vercel Production имеет статус `Ready` и собирает `dist-unified` из `vercel.json`.
7. Живой `https://sushipanda.rs/`, `/meni`, QR-варианты `?grad=kg|kv|ja`, `/ketering`, `/admin` и `/config.js` отвечают 200. В `config.js` указан нужный проект Supabase, секретного ключа нет. `https://catering.sushipanda.rs/` и старые маршруты кейтеринга отвечают 308 на `https://sushipanda.rs/ketering`. Vercel подтвердил DNS поддомена как `configured_correctly`; менять Cloudflare не потребовалось.
8. Для аудита добавлены отдельные статические OG-картинки 1200×630 в `site/`, `robots.txt` и sitemap на три публичные страницы. Главная откладывает крупное фото кейтеринга до прокрутки, а картинки меню и кейтеринга получают `src` только при открытии разделов. На мобильной ширине 390 px зазор под словом PANDA измерен как 16 px. Настройка `www` сохранена на уровне домена Vercel, отдельно от `vercel.json`.

## Как повторить работу через CLI

```sh
# Выделить профиль бизнес-аккаунта (не использовать старый adso.baz)
export SUPABASE_HOME=/private/tmp/sushipanda-supabase-business
supabase login --name sushi-panda-business --no-browser --output-format text
supabase projects list --profile sushi-panda-business
supabase link --project-ref aeflgdvcljqvtapaxsxs --profile sushi-panda-business
supabase db push --linked --dry-run --profile sushi-panda-business
supabase db push --linked --profile sushi-panda-business
supabase config push --project-ref aeflgdvcljqvtapaxsxs --profile sushi-panda-business
supabase projects api-keys --project-ref aeflgdvcljqvtapaxsxs --profile sushi-panda-business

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

При повторном входе в Supabase используйте **бизнес-аккаунт** `sushipanda.rs@gmail.com`. Обязательно передавайте `--profile sushi-panda-business` командам управления проектом: одного `SUPABASE_HOME` недостаточно, иначе CLI может выбрать прежний аккаунт Asteroid Shiba и вернуть 403. Для `supabase db push` нужен пароль Postgres проекта из настроек Supabase; его нельзя класть в Git или handoff. Публичные URL и anon-ключ можно повторно взять через `supabase projects api-keys`; `service_role` хранить только в локальном окружении на время импорта. Новую выгрузку загружать командой `node backend/scripts/import-db.mjs --dry`, затем `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node backend/scripts/import-db.mjs`. Скрипт делает upsert по `(collection,id)`; перед повторным импортом сверить изменения в источнике.

Git push использует аккаунт `crptxprt` из macOS Keychain. Во время выкладки сохранённые токены `gh` были недействительны, а активным значился другой аккаунт; перед новыми PR нужно выполнить `gh auth login -h github.com` под `crptxprt` либо явно использовать уже действующие учётные данные Git. Временные каталоги `/private/tmp/...` и их сессии могут исчезнуть после перезагрузки. Пароли и токены в этой документации не хранятся.

## Админка: обновление 30 ноября 2026

В `site/index.html` перенесены иконки, собственные выпадающие списки, удаление категорий с переносом или удалением позиций, последовательная нумерация 1…N, переходы между позициями и категориями, блок безубыточности и калькулятор прибыли. При добавлении новая категория скрыта до включения видимости. Напиткам без явно указанной упаковки не добавляется расход 1 RSD на салфетку в зале; явно заданные предметы для напитков сохраняются.

Локальная проверка на копии 479 документов прошла при 1440 и 390 px: нет горизонтальной прокрутки страницы и ошибок JS, списки работают мышью, клавиатурой и касанием; перенос категории №2 на №5, добавление, удаление пустой и непустой категории и новое место №6 для позиции в Gunkani выполнены. `tools/tests/a6.js` запущен до и после изменения формулы с локальным Chrome: изменились только 17 напитков в зале (−1 RSD упаковки, +1 RSD остатка с порции); Wolt и Glovo не изменились. На живом Supabase временные скрытые категории и позиция созданы, перенесены и удалены с правами Auth-администратора; `is_admin() = true`, закрытые расходы видны (49), анонимному клиенту — 0. Временные записи удалены.

## Что осталось проверить

Вход владельца и чтение главной страницы админки проверены. Перед реальной работой с меню отдельно проверить сохранение новой цены и загрузку фото через админку.

Форма заявки на кейтеринг по решению владельца **не добавляется**: на странице остаются телефон и WhatsApp. Не публиковать `db-export/`, техкарты, зарплаты, расходы, служебный ключ, локальные `.env` и тестовые HTML-файлы.

Приложенный файл `/Users/alexandrugabara/Downloads/Tehnoloska_karta_Gyoze_Tempura_gambori_Pileci_ramen_Krasti_Krab.pages` не преобразован в записи базы: текущие 479 документов взяты из исходной выгрузки. Перед изменением техкарт из этого файла нужно извлечь и сверить рецептуры отдельно. Платный план или платные дополнения при создании Supabase-проекта не выбирались; фактические расходы следует контролировать в панелях Supabase и Vercel.
