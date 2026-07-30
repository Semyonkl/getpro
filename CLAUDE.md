@AGENTS.md

# GetPro — конвенции проекта

Маркетплейс заявок на услуги специалистов. Клиенты публикуют заявки (`requests`),
специалисты присылают предложения (`offers`), принятое предложение превращается
в заказ (`order`), по заказу оставляют отзыв (`review`).

## Стек

- **Next.js 16** (App Router) + **React 19** — server actions, RSC. Перед написанием
  кода под Next читай `node_modules/next/dist/docs/` (см. AGENTS.md — API отличаются).
- **Supabase** (`@supabase/ssr`) — БД, auth, RLS. Клиенты: `lib/supabase/{server,client,middleware}.ts`.
- **Zod 4** — валидация форм (`lib/validation.ts`).
- **react-hook-form** + `@hookform/resolvers`.
- **Tailwind 4** + компоненты в `components/ui/`.
- **i18n** — свой, три языка: `en` / `ru` / `he` (he = RTL).
- **Vitest** — юнит-тесты для `src/lib/**`.

## Команды

```bash
npm run dev            # разработка
npm run build          # прод-сборка
npm run lint           # eslint
npm test               # vitest run (все тесты)
npm run test:watch     # watch
npm run test:coverage  # покрытие (цель по lib/** — ~100%)
npx tsc --noEmit       # проверка типов
```

## Паттерн server action (обязательный)

Все мутации — в `src/app/*/actions.ts` с `"use server"`. Канонический вид
(см. `src/app/requests/actions.ts`):

```ts
"use server";
export async function createX(_prev: State, formData: FormData): Promise<State> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");                       // 1. аутентификация

  const { dict } = await getI18n();                    // 2. словарь для ошибок
  const parsed = xSchema(dict.validation).safeParse({  // 3. валидация Zod
    field: formData.get("field"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? dict.validation.checkData };
  }

  const { data, error } = await supabase.from("x").insert({ ...parsed.data, owner_id: user.id });
  if (error) return { error: error.message };          // 4. ошибка БД → в State

  revalidatePath("/x");                                 // 5. ревалидация + redirect
  redirect(`/x/${data.id}`);
}
```

- Тип возврата формы: `type State = { error?: string }`.
- Операции, требующие атомарности между таблицами, — через **RPC** (SECURITY DEFINER),
  как `accept_offer` в `acceptOffer`. Не делай многошаговые записи из JS.

## Валидация (`src/lib/validation.ts`)

- Схема — это **функция от словаря**: `export const xSchema = (v: V) => z.object({...})`,
  где `V = Dictionary["validation"]`. Сообщения ошибок берутся из `v.*`.
- Тип входа: `export type XInput = z.infer<ReturnType<typeof xSchema>>;`.
- Категории — только из `CATEGORY_KEYS` (`lib/i18n/config.ts`): `z.enum(CATEGORY_KEYS)`.

## i18n — правило синхронности

- `en.ts` — источник истины: из него выводится тип `Dictionary`.
- `ru.ts` и `he.ts` **обязаны** структурно совпадать с `en.ts` — иначе `tsc` падает
  (`dictionaries.ts` объявляет `Record<Locale, Dictionary>`). Паритет ключей гарантирует
  компилятор, отдельная проверка не нужна.
- Добавляя ключ — добавляй сразу во все три словаря с осмысленным переводом.
- `he` — RTL; учитывай направление в UI-строках.

## Supabase / RLS — правило безопасности

- Схема — SQL-миграции в `supabase/migrations/NNNN_name.sql` (применяются в SQL Editor,
  идемпотентны). Нумерация последовательная.
- Каждая таблица с пользовательскими данными **обязана** иметь RLS-политики.
- **Урок из `0002`:** нельзя ссылаться из политики одной таблицы на другую напрямую —
  это даёт взаимную рекурсию (ошибка 42P17). Межтабличные проверки выноси в
  `SECURITY DEFINER`-функции (`is_request_owner`, `has_offer_on_request`, …), они
  обходят RLS и разрывают цикл.
- Это маркетплейс: всегда проверяй, что юзер не видит и не меняет **чужие** заявки,
  офферы, заказы и отзывы — и на уровне запроса (`.eq("owner_id", user.id)`), и в RLS.

## Приватность контактов (миграция `0004`)

- `profiles` читает только **владелец** (`id = auth.uid()`) и **контрагент по заказу**
  (`shares_order_with`). Телефон и полная фамилия — приватны.
- Всё, что видят посторонние, идёт из представления **`public_profiles`**: там нет
  телефона, а имя маскировано (`display_name` → «Иван П.»). Тип — `PublicProfile`.
- RLS работает по строкам, не по колонкам, поэтому подмножество колонок отдаётся
  представлением с `security_invoker = off` (обходит RLS таблицы).
- **Правило:** любой новый экран, показывающий чужой профиль, читает `public_profiles`,
  а не `profiles`. Контакты допустимы только там, где есть общий `order`
  (сейчас — страница `/orders`).

## Фотографии заявки (миграция `0005`)

- Файлы — в **приватном** бакете Storage `request-images`, в БД только пути:
  `requests.images text[]`. Путь — `{client_id}/{request_id}/{index}.{ext}`.
- Лимиты (6 файлов × 5 МБ, JPEG/PNG/WebP/GIF) заданы трижды: `src/lib/images.ts`
  (форма + server action), настройки бакета и constraint `requests_images_valid`.
  Меняешь один — меняй все.
- Загрузка идёт через server action, поэтому в `next.config.ts` поднят
  `serverActions.bodySizeLimit`. Если меняешь лимиты — пересчитай и его.
- **Правило:** прямых ссылок на файлы не бывает. Показ — только через
  `signRequestImages` (подписанные ссылки, час жизни). Право на файл равно праву
  видеть заявку: политика чтения зовёт `can_view_request_image` (SECURITY DEFINER,
  как требует урок из `0002`) и повторяет условия политики `requests visible`.
- В карточках (`request-card`) снимки не показываем — только счётчик: карточки
  прилетают и по realtime, подписывать ссылки там негде.

## Переписка (миграция `0006`)

- Диалог — на пару **(заявка, специалист)**, тот же ключ, что и `unique` у `offers`.
  Открывается триггером при подаче предложения (`open_conversation_for_offer`),
  поэтому insert-политики на `conversations` нет вовсе.
- Всё поведение задаёт **стадия** (`thread_stage` в SQL, `threadStage` в
  `src/lib/messages.ts`): `pre_order` (заявка `open` + предложение `active`) —
  писать можно, контакты запрещены; `order` (есть заказ) — писать можно, фильтр
  снят, контакты и так раскрыты по `0004`; `closed` — только чтение.
- **Правило:** запрет контактов живёт **в БД** (триггер `messages_guard`), а не
  только в server action: action обходится прямым POST в PostgREST. `messages.ts`
  повторяет тот же алгоритм для мгновенной ошибки в форме — меняешь один,
  меняй оба (как с лимитами картинок в `0005`).
- Свободные тексты тоже фильтруются (`noContacts` в `lib/validation.ts`):
  `requests.title/description/address_hint`, `offers.message`, `profiles.bio`.
  Иначе телефон просто переезжает в другое поле.
- Вложений в переписке нет: фотография визитки прошла бы любой фильтр.
- `messages.flagged` ставит только триггер (значение от клиента игнорируется) —
  это след для будущей модерации, в UI не показывается.
- Отметка о прочтении — через RPC `mark_thread_read`: RLS не ограничивает
  колонки, поэтому напрямую править своё поле нельзя.

## Матчинг заявок по профессиям (миграция `0004`)

- Открытую заявку видит и может взять **только специалист с подходящей профессией**:
  `requests.category ∈ profiles.professions`. В RLS — `can_serve_category` /
  `can_serve_request` (SECURITY DEFINER, как требует урок из `0002`).
- В приложении то же правило — через `src/lib/skills.ts` (`canServeCategory`,
  `serviceableCategories`, `isSpecialistRole`). Дублирование намеренное: RLS
  обеспечивает безопасность, TS — корректные пустые состояния, счётчики и фильтры.
- Специалист без профессий не видит ленту вовсе — вместо неё зовём заполнить профиль.

## Окружения (staging / production)

- Два окружения, у каждого **своя** база Supabase и свой проект Vercel; общий
  только репозиторий. Полный рунбук — `docs/environments.md`.
- **staging** — текущая база (`sdotpnryxjyhswhiwhyu`), деплоится автоматически
  на каждый мерж в `main` (git-интеграция Vercel). `.mcp.json` смотрит сюда.
- **production** — отдельная база, отдельный проект Vercel **без git-подключения**.
  Деплой только руками: Actions → *Deploy to production* (гейт `tsc + eslint +
  vitest`, затем approve в Environment `production`).
- **Правило порядка:** новая миграция сначала накатывается в staging-базу и
  проверяется там, и только потом — в прод-базу, **до** запуска прод-деплоя.
  Схема живёт вне кода (SQL Editor), поэтому код умеет уезжать вперёд базы;
  workflow отдельно требует подтвердить, что миграции применены.
- Прод-переменные в Vercel заводятся с `--no-sensitive`: sensitive-значения
  не читаются обратно, `vercel pull` их не отдаст, и `NEXT_PUBLIC_*` попадёт
  в бандл как `undefined`.
- Сидер (`npm run seed:specialists`) — только против staging.

## Тесты

- Дерево `tests/unit/lib/**` повторяет `src/lib/**`. Стиль — см. существующие тесты.
- Покрываем чистую логику `lib/`. Обёртки над `@supabase/ssr` и данные словарей не покрываем
  (см. `tests/README.md`).
- Внешнее (`next/headers`, Supabase, redirect) — мокаем.
