// Подбор заявок по профессиям специалиста.
//
// Маркетплейс матчинговый: открытую заявку видит и может взять только
// специалист с подходящей профессией (сантехник не видит заявку на уборку).
// Здесь — чистая логика для UI и server actions; на уровне БД то же правило
// закреплено в RLS (can_serve_category / can_serve_request, миграция 0004).

import { CATEGORY_KEYS, type CategoryKey } from "@/lib/i18n/config";
import type { UserRole } from "@/lib/types";

/** Может ли пользователь с такой ролью откликаться на заявки. */
export const isSpecialistRole = (role: UserRole | null | undefined): boolean =>
  role === "specialist" || role === "both";

/** Может ли пользователь с такой ролью публиковать заявки. */
export const isClientRole = (role: UserRole | null | undefined): boolean =>
  role === "client" || role === "both";

/**
 * Соответствует ли категория заявки профессиям специалиста.
 * Пустой список профессий не подходит ни к одной заявке — специалист
 * сначала должен указать, чем занимается.
 */
export function canServeCategory(
  professions: readonly string[] | null | undefined,
  category: string | null | undefined
): boolean {
  if (!professions?.length || !category) return false;
  return professions.includes(category);
}

/**
 * Категории, доступные специалисту, в каноническом порядке CATEGORY_KEYS.
 * Используется для фильтров в UI: показывать чужие категории бессмысленно.
 * Неизвестные (устаревшие) значения из профиля отбрасываются.
 */
export function serviceableCategories(
  professions: readonly string[] | null | undefined
): CategoryKey[] {
  if (!professions?.length) return [];
  return CATEGORY_KEYS.filter((key) => professions.includes(key));
}
