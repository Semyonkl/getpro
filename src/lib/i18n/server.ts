import "server-only";
import { cookies, headers } from "next/headers";
import {
  LOCALE_COOKIE,
  COUNTRY_COOKIE,
  isLocale,
  isCountry,
  type Locale,
  type Country,
} from "./config";
import { detectLocale, detectCountry } from "./detect";
import { getDictionary, type Dictionary } from "./dictionaries";

/** Текущий язык: cookie, иначе — Accept-Language. */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;

  const h = await headers();
  return detectLocale(h.get("accept-language"));
}

/** Текущая страна: cookie, иначе — geo-заголовок / Accept-Language. */
export async function getCountry(): Promise<Country> {
  const store = await cookies();
  const fromCookie = store.get(COUNTRY_COOKIE)?.value;
  if (isCountry(fromCookie)) return fromCookie;

  const h = await headers();
  return detectCountry(
    h.get("x-vercel-ip-country") ?? h.get("x-country"),
    h.get("accept-language")
  );
}

export interface I18n {
  locale: Locale;
  country: Country;
  dict: Dictionary;
}

/** Всё сразу — удобно для серверных компонентов. */
export async function getI18n(): Promise<I18n> {
  const [locale, country] = await Promise.all([getLocale(), getCountry()]);
  return { locale, country, dict: getDictionary(locale) };
}
