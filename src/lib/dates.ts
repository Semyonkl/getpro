import { format, formatDistanceToNow, isPast } from "date-fns";
import { ru } from "date-fns/locale";

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return format(new Date(value), "d MMM yyyy, HH:mm", { locale: ru });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return format(new Date(value), "d MMM yyyy", { locale: ru });
}

export function fromNow(value: string): string {
  return formatDistanceToNow(new Date(value), { addSuffix: true, locale: ru });
}

export function isExpired(value: string | null | undefined): boolean {
  if (!value) return false;
  return isPast(new Date(value));
}

/** Диапазон желаемого времени в читаемом виде. */
export function formatTimeWindow(
  from: string | null,
  to: string | null
): string {
  if (!from && !to) return "Любое время";
  if (from && to) return `${formatDateTime(from)} — ${formatDateTime(to)}`;
  if (from) return `с ${formatDateTime(from)}`;
  return `до ${formatDateTime(to)}`;
}
