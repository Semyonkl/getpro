# Окружения: staging и production

Два независимых окружения, у каждого своя база Supabase и свой проект Vercel.
Общий у них только репозиторий.

| | staging | production |
|---|---|---|
| Когда деплоится | автоматически на каждый мерж в `main` | только руками: Actions → **Deploy to production** |
| Кто деплоит | git-интеграция Vercel | GitHub Actions (`deploy-production.yml`) |
| Проект Vercel | текущий, подключён к git | новый, **без** git-подключения |
| База Supabase | текущая (`sdotpnryxjyhswhiwhyu`) | новая, создаётся отдельно |
| Миграции | накатываются первыми, здесь проверяются | накатываются перед деплоем |
| Данные | тестовые, сидер разрешён | живые, сидер **запрещён** |

Почему прод-проект Vercel не подключён к git: оба проекта смотрят в один
репозиторий, и при git-подключении прод собирался бы на каждый пуш в `main` —
то есть ровно то, чего мы избегаем. Без подключения собрать прод можно только
через workflow, а он требует и гейт, и approve.

Почему схема БД накатывается руками: миграции применяются в SQL Editor —
конвенция проекта (см. CLAUDE.md). Схема живёт вне кода, значит код умеет
уезжать вперёд базы, и workflow отдельно спрашивает подтверждение, что
миграции применены.

---

## Порядок работы (каждый день)

```
ветка → PR в main → CI-гейт на PR → мерж
  ↓
staging собирается сам, проверяем на нём
  ↓
миграции (если есть) накатываем в прод-базу
  ↓
Actions → Deploy to production → ref=main → «да» → Run
  ↓
гейт (tsc + eslint + vitest) → approve → прод
```

Правило про миграции: **сначала staging, потом production.** Новая миграция
идёт в staging-базу, проверяется там, и только потом — в прод-базу, до запуска
деплоя. Иначе прод-код встретит старую схему.

---

## Разовая настройка

Дальше — то, что нужно сделать один раз. Порядок важен: прод-база должна
существовать раньше, чем прод-проект Vercel, а тот — раньше, чем секреты GitHub.

### 1. Текущее окружение → staging

В существующем проекте Vercel:

1. **Settings → Git**: `Production Branch` = `main`. Мерж в `main` даёт деплой
   staging — это требование №1, и оно уже выполняется git-интеграцией.
2. *По желанию* — **Settings → General**: переименуйте проект в `getpro-staging`,
   чтобы позже не путать его с прод-проектом. Учтите цену: домен `*.vercel.app`
   изменится вслед за именем, и его придётся поправить в **текущей** базе
   Supabase (Authentication → URL Configuration), иначе сломаются редиректы
   после логина. Если не хочется — оставьте имя как есть.
3. Переменные окружения (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   уже указывают на текущую базу — её и оставляем как staging. Менять нечего.

Текущая база становится staging «по факту»: ничего переносить не нужно.
`.mcp.json` тоже смотрит на неё (`--project-ref=sdotpnryxjyhswhiwhyu`) — то
есть MCP-доступ Claude остаётся на staging, что и требуется.

### 2. Прод-база Supabase

1. [supabase.com](https://supabase.com) → **New project**, имя `getpro-production`.
   Регион — ближе к пользователям. Пароль базы сохраните в менеджере паролей.
2. **SQL Editor** → примените миграции **строго по порядку**, каждую отдельным
   запуском, проверяя, что прошла без ошибок:

   ```
   supabase/migrations/0001_init.sql
   supabase/migrations/0002_fix_rls_recursion.sql
   supabase/migrations/0003_i18n_category_keys.sql
   supabase/migrations/0004_private_contacts_and_skill_matching.sql
   supabase/migrations/0005_request_images.sql
   supabase/migrations/0006_messaging.sql
   ```

   Storage-бакет `request-images` заводит сама `0005` (приватный, 5 МБ,
   JPEG/PNG/WebP/GIF) — руками в дашборде создавать не нужно. После `0006`
   проверьте, что в **Database → Publications → supabase_realtime** есть
   `requests`, `offers` и `messages`: без них realtime-обновления не придут.

   > `0001` — единственная миграция, которую **нельзя перезапустить**: строки
   > `alter publication supabase_realtime add table …` в конце файла идут без
   > защиты `if not exists` (в `0006` она есть) и на втором прогоне падают,
   > откатывая весь запуск. На пустой базе это неважно — она применяется один
   > раз. Просто не запускайте её повторно «на всякий случай».
3. **Authentication → Providers → Email**: в проде **включите** `Confirm email`
   (в staging он для удобства выключен — это единственное намеренное расхождение
   настроек между окружениями).
4. **Authentication → URL Configuration**: `Site URL` и `Redirect URLs` —
   прод-домен. Пока домена нет, поставьте `https://<прод-проект>.vercel.app` и
   вернитесь сюда, когда появится свой домен.
5. **Project Settings → API**: скопируйте `Project URL` и `anon public` —
   понадобятся на шаге 3.

> `service_role` из прод-проекта в CI не нужен: его читает только
> `scripts/seed-specialists.mjs`. Сидер против прода не запускается — он
> создаёт сотню фиктивных аккаунтов и умеет их удалять по маске.

### 3. Прод-проект Vercel (без git)

Локально, из корня репозитория:

```bash
npx vercel login
npx vercel project add getpro-production
npx vercel link --yes --project getpro-production
```

`vercel link` создаёт `.vercel/` — он в `.gitignore`, в репозиторий не попадёт.
Проект создан из CLI и потому не подключён к git: автодеплоя у него нет.

Переменные окружения. **`--no-sensitive` здесь обязателен:**

```bash
echo "https://<прод-ref>.supabase.co" | npx vercel env add NEXT_PUBLIC_SUPABASE_URL production --no-sensitive
echo "<прод-anon-key>"                | npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production --no-sensitive
```

Почему: `vercel env add` по умолчанию делает прод-переменную *sensitive*, а
такие значения [не читаются обратно никогда](https://vercel.com/docs/environment-variables/sensitive-environment-variables).
Workflow собирает приложение на раннере GitHub (`vercel build`) и берёт
переменные через `vercel pull` — sensitive-значения он не получит, `NEXT_PUBLIC_*`
впечатается в клиентский бандл как `undefined`, и деплой уедет «успешно»
сломанным. Секрета тут и нет: `NEXT_PUBLIC_*` по определению публичны, они
видны в исходниках страницы. Шаг `Check production env vars` в workflow ловит
эту ошибку, но лучше не наступать.

Проверьте фреймворк и запишите ID проекта:

```bash
npx vercel project inspect getpro-production
```

`Project ID` (`prj_…`) и `Team/Org ID` (`team_…`) нужны на шаге 4. Они также
лежат в `.vercel/project.json` после `vercel link`.

### 4. Секреты и Environment в GitHub

Сначала токен: [vercel.com/account/tokens](https://vercel.com/account/tokens) →
Create, scope — тот же аккаунт/команда, что и проекты.

**4.1. Создайте Environment** (первым: без него некуда положить его секрет).
Репозиторий → **Settings → Environments → New environment** → имя `production`
— ровно так, workflow ссылается на него по имени. Внутри:

- **Required reviewers** — добавьте себя. Это и есть approve-шаг: workflow
  пройдёт гейт, остановится и будет ждать вашего подтверждения.
- **Deployment branches and tags** — `Selected branches` → `main`. Тогда прод
  можно собрать только из `main`, а не из случайной ветки.

Репозиторий публичный, так что required reviewers доступны на бесплатном тарифе.

**4.2. Секреты.**

| Секрет | Значение | Куда положить |
|---|---|---|
| `VERCEL_TOKEN` | токен Vercel | Settings → Secrets and variables → Actions |
| `VERCEL_ORG_ID` | `team_…` / ID личного аккаунта | там же |
| `VERCEL_PROJECT_ID` | `prj_…` **прод**-проекта | Environment `production` (Environment secrets) |

`VERCEL_PROJECT_ID` кладём именно в Environment, а не в репозиторий: тогда
прод-workflow физически не может задеплоить в staging-проект — вне job'а с
`environment: production` этого секрета просто не существует.

### 5. Защита `main` (рекомендуется)

**Settings → Rules → Rulesets → New branch ruleset** на `main`:
`Require a pull request before merging` + `Require status checks to pass` →
добавьте проверку **`Gate / tsc + eslint + vitest`** (появится в списке после
первого прогона CI на пул-реквесте). Тогда в staging не попадёт код, не
прошедший гейт.

---

## Как деплоить в production

1. Убедитесь, что нужный коммит проверен на staging.
2. Если после последнего прод-деплоя добавились миграции — накатите их в
   прод-базу через SQL Editor.
3. GitHub → **Actions** → **Deploy to production** → **Run workflow**:
   - `Что деплоим` — `main` (или конкретный тег/SHA);
   - `Миграции … накатаны в ПРОД-базу?` — `да`.
4. Прогонится гейт, затем workflow встанет на approve — подтвердите.
5. В summary запуска будет ссылка на деплой и **какая база Supabase** к нему
   привязана. Сверьте: это последний рубеж против «прод на staging-базе».

### Откат

Прод-деплой — это `vercel deploy --prod`, поэтому откат делается на стороне
Vercel: **Deployments** → предыдущий успешный → **Promote to Production**
(мгновенно, без сборки). Альтернатива — запустить workflow повторно с
`ref` = предыдущий SHA. Первый способ быстрее; второй оставляет след в Actions.

Если в откатываемом релизе была миграция — сначала решите, что делать со
схемой. Миграции проекта аддитивны и downgrade-скриптов не имеют, так что
обычно схему оставляют как есть, а откатывают только код.

---

## Чего в этой схеме нет

- **Автотеста прод-схемы.** Ответ «да» — честное слово, а не
  проверка. Если начнёт подводить, следующий шаг — перевести миграции на
  Supabase CLI (`supabase db push`) и накатывать их в том же workflow;
  это потребует переименовать `0001…0006` в формат CLI и завести
  `supabase/config.toml`.
- **Баннера «STAGING» в интерфейсе.** Окружения различаются только доменом,
  и на staging легко забыть, где находишься.
- **Своего домена у прода.** Пока `*.vercel.app`. Когда появится домен —
  поправьте `Site URL` и `Redirect URLs` в прод-Supabase (шаг 2.4).
