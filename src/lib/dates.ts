import { format, formatDistanceToNow, isPast, isSameDay } from "date-fns";
import { enUS, ru, he } from "date-fns/locale";
import { fmt, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const DATE_FNS_LOCALE = { en: enUS, ru, he } as const;

export function formatDateTime(
  value: string | null | undefined,
  locale: Locale
): string {
  if (!value) return "—";
  return format(new Date(value), "d MMM yyyy, HH:mm", {
    locale: DATE_FNS_LOCALE[locale],
  });
}

export function formatDate(
  value: string | null | undefined,
  locale: Locale
): string {
  if (!value) return "—";
  return format(new Date(value), "d MMM yyyy", {
    locale: DATE_FNS_LOCALE[locale],
  });
}

/** Только время — подпись под сообщением в переписке. */
export function formatTime(
  value: string | null | undefined,
  locale: Locale
): string {
  if (!value) return "—";
  return format(new Date(value), "HH:mm", {
    locale: DATE_FNS_LOCALE[locale],
  });
}

/** Один ли календарный день (разделители дат в переписке). */
export function isSameDayISO(a: string, b: string): boolean {
  return isSameDay(new Date(a), new Date(b));
}

export function fromNow(value: string, locale: Locale): string {
  return formatDistanceToNow(new Date(value), {
    addSuffix: true,
    locale: DATE_FNS_LOCALE[locale],
  });
}

export function isExpired(value: string | null | undefined): boolean {
  if (!value) return false;
  return isPast(new Date(value));
}

/** Диапазон желаемого времени в читаемом виде. */
export function formatTimeWindow(
  from: string | null,
  to: string | null,
  locale: Locale,
  dict: Dictionary
): string {
  if (!from && !to) return dict.dates.anyTime;
  if (from && to)
    return fmt(dict.dates.window, {
      from: formatDateTime(from, locale),
      to: formatDateTime(to, locale),
    });
  if (from) return fmt(dict.dates.from, { date: formatDateTime(from, locale) });
  return fmt(dict.dates.to, { date: formatDateTime(to, locale) });
}
