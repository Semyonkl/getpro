# Тесты

Юнит-тесты на [Vitest](https://vitest.dev/). Покрывают чистую логику приложения
в `src/lib` (i18n, валидация, даты, утилиты, аутентификация).

## Запуск

```bash
npm test            # прогон всех тестов один раз
npm run test:watch  # watch-режим
npm run test:coverage
```

## Структура

Дерево тестов повторяет дерево исходников (`tests/unit/lib/**` ↔ `src/lib/**`):

```
tests/
├── helpers/
│   └── validation-dict.ts     # минимальный словарь сообщений валидации
└── unit/
    └── lib/
        ├── utils.test.ts          # cn() — объединение Tailwind-классов
        ├── dates.test.ts          # форматирование дат и диапазонов времени
        ├── validation.test.ts     # zod-схемы форм (login/register/…)
        ├── images.test.ts         # лимиты и пути фотографий заявки
        ├── messages.test.ts       # стадии диалога, непрочитанное, фильтр контактов
        ├── auth.test.ts           # getCurrentUser / requireProfile (Supabase + redirect замоканы)
        └── i18n/
            ├── config.test.ts       # константы, type guards, fmt()
            ├── detect.test.ts       # detectLocale / detectCountry по заголовкам
            ├── format.test.ts       # цены, символ валюты, подписи городов/категорий
            ├── dictionaries.test.ts # соответствие структуры словарей en/ru/he
            └── actions.test.ts      # setLocale / setCountry (next/headers замоканы)
```

## Что покрыто

Конфигурация (`vitest.config.ts`) собирает покрытие по `src/lib/**`. Достигнуто
100% строк/функций и ~99% ветвей. Из области покрытия исключены:

- `src/lib/supabase/**` — тонкие обёртки над `@supabase/ssr` (интеграционный слой);
- `src/lib/i18n/server.ts` — импортирует `server-only`; его логика (detect/config) проверяется отдельно;
- `src/lib/i18n/dictionaries/**` — данные, проверяются структурно в `dictionaries.test.ts`;
- `src/lib/types.ts` — только типы, без рантайма.

React-компоненты (`src/components`, `src/app`) не покрыты — это отдельный слой
(RTL + jsdom), который можно добавить поверх текущей инфраструктуры.
