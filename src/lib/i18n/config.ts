// ============================================================================
// i18n / l10n конфигурация: языки, страны, города, валюты.
// Язык (locale) и страна (country) — независимые оси:
//   * язык управляет текстом интерфейса (en / ru / he);
//   * страна управляет списком городов и валютой (US / IL).
// ============================================================================

export const LOCALES = ["en", "ru", "he"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Языки с письмом справа налево. */
export const RTL_LOCALES: readonly Locale[] = ["he"];
export const isRtl = (locale: Locale): boolean => RTL_LOCALES.includes(locale);
export const dir = (locale: Locale): "rtl" | "ltr" =>
  isRtl(locale) ? "rtl" : "ltr";

export const isLocale = (v: string | undefined | null): v is Locale =>
  !!v && (LOCALES as readonly string[]).includes(v);

export const COUNTRIES = ["US", "IL"] as const;
export type Country = (typeof COUNTRIES)[number];
export const DEFAULT_COUNTRY: Country = "US";

export const isCountry = (v: string | undefined | null): v is Country =>
  !!v && (COUNTRIES as readonly string[]).includes(v);

// Имена cookie, в которых хранится выбор пользователя.
export const LOCALE_COOKIE = "lang";
export const COUNTRY_COOKIE = "country";
// Год жизни cookie.
export const I18N_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// ---------- Валюта и формат чисел -------------------------------------------
/** Код валюты (ISO 4217) для каждой страны. */
export const COUNTRY_CURRENCY: Record<Country, string> = {
  US: "USD",
  IL: "ILS",
};

/** BCP-47 локаль для Intl.NumberFormat / date-fns по языку интерфейса. */
export const NUMBER_LOCALE: Record<Locale, string> = {
  en: "en-US",
  ru: "ru-RU",
  he: "he-IL",
};

// ---------- Города ----------------------------------------------------------
// Хранится СТАБИЛЬНЫЙ КЛЮЧ (например "tel_aviv"); отображаемое имя берётся из
// словаря (dict.cities[key]). Значение "other" — «другой город».
export const CITY_KEYS_BY_COUNTRY: Record<Country, readonly string[]> = {
  US: [
    "new_york",
    "los_angeles",
    "chicago",
    "houston",
    "phoenix",
    "san_diego",
    "miami",
    "seattle",
    "other",
  ],
  IL: [
    "tel_aviv",
    "jerusalem",
    "haifa",
    "rishon_lezion",
    "petah_tikva",
    "ashdod",
    "beer_sheva",
    "netanya",
    "other",
  ],
};

/** Все ключи городов (для типизации словаря). */
export const ALL_CITY_KEYS = [
  ...CITY_KEYS_BY_COUNTRY.US,
  ...CITY_KEYS_BY_COUNTRY.IL,
] as const;

// ---------- Категории работ (стабильные ключи) ------------------------------
// В БД (requests.category, profiles.professions[]) хранится ключ, например
// "plumber". Отображаемое имя берётся из словаря (dict.categories[key]).
export const CATEGORY_KEYS = [
  "plumber",
  "electrician",
  "handyman",
  "carpenter",
  "painter",
  "tiler",
  "furniture_assembly",
  "cleaning",
  "hvac",
  "mover",
  "appliance_repair",
  "other",
] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];

// ---------- Простая интерполяция шаблонов -----------------------------------
/** Заменяет плейсхолдеры вида {name} значениями из params. */
export function fmt(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    k in params ? String(params[k]) : `{${k}}`
  );
}
