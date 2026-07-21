// Форматирование, зависящее от страны (валюта) и языка (числа, названия).
import {
  COUNTRY_CURRENCY,
  NUMBER_LOCALE,
  type Country,
  type Locale,
} from "./config";
import type { Dictionary } from "./dictionaries";

/** Форматирует цену в валюте страны, числом по правилам языка. */
export function formatPrice(
  value: number | null | undefined,
  country: Country,
  locale: Locale
): string {
  if (value == null) return "—";
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "currency",
    currency: COUNTRY_CURRENCY[country],
    maximumFractionDigits: 0,
  }).format(value);
}

/** Символ валюты страны (например $ или ₪) для подписей полей. */
export function currencySymbol(country: Country, locale: Locale): string {
  const parts = new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "currency",
    currency: COUNTRY_CURRENCY[country],
    maximumFractionDigits: 0,
  }).formatToParts(0);
  return parts.find((p) => p.type === "currency")?.value ?? COUNTRY_CURRENCY[country];
}

/**
 * Отображаемое имя города по ключу. Для устаревших свободных значений
 * (не из справочника) возвращает исходную строку.
 */
export function cityLabel(
  dict: Dictionary,
  key: string | null | undefined
): string {
  if (!key) return dict.common.notSpecified;
  return (dict.cities as Record<string, string>)[key] ?? key;
}

/** Отображаемое имя категории по ключу (fallback — исходная строка). */
export function categoryLabel(
  dict: Dictionary,
  key: string | null | undefined
): string {
  if (!key) return "";
  return (dict.categories as Record<string, string>)[key] ?? key;
}
