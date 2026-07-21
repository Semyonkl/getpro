// Определение языка и страны из HTTP-заголовков.
// Чистые функции без server-only зависимостей — используются и в proxy (edge),
// и в серверных компонентах.
import {
  LOCALES,
  DEFAULT_LOCALE,
  type Locale,
  COUNTRIES,
  DEFAULT_COUNTRY,
  type Country,
} from "./config";

/** Разбирает Accept-Language в упорядоченный список кодов языков. */
function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.trim().toLowerCase(), q: q ? parseFloat(q) : 1 };
    })
    .filter((x) => x.tag)
    .sort((a, b) => b.q - a.q)
    .map((x) => x.tag);
}

/** Выбирает поддерживаемый язык по Accept-Language, иначе — язык по умолчанию. */
export function detectLocale(acceptLanguage: string | null | undefined): Locale {
  for (const tag of parseAcceptLanguage(acceptLanguage)) {
    const base = tag.split("-")[0];
    const match = LOCALES.find((l) => l === base);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

/**
 * Определяет страну по geo-заголовку (например x-vercel-ip-country),
 * иначе — по региону из Accept-Language (he → IL), иначе — страна по умолчанию.
 * Поддерживаются только US и IL.
 */
export function detectCountry(
  geoCountry: string | null | undefined,
  acceptLanguage: string | null | undefined
): Country {
  const geo = geoCountry?.toUpperCase();
  if (geo && (COUNTRIES as readonly string[]).includes(geo)) {
    return geo as Country;
  }

  for (const tag of parseAcceptLanguage(acceptLanguage)) {
    const parts = tag.split("-");
    const region = parts[1]?.toUpperCase();
    if (region && (COUNTRIES as readonly string[]).includes(region)) {
      return region as Country;
    }
    // Иврит без региона → Израиль.
    if (parts[0] === "he") return "IL";
  }
  return DEFAULT_COUNTRY;
}
