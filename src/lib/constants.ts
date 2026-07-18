/** Категории работ / профессии специалистов. */
export const CATEGORIES = [
  "Сантехник",
  "Электрик",
  "Мастер на час",
  "Плотник",
  "Маляр",
  "Плиточник",
  "Сборщик мебели",
  "Клининг",
  "Кондиционеры",
  "Грузчик",
  "Ремонт техники",
  "Другое",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Список городов для примера (можно расширять). */
export const CITIES = [
  "Москва",
  "Санкт-Петербург",
  "Новосибирск",
  "Екатеринбург",
  "Казань",
  "Нижний Новгород",
  "Другой",
] as const;

export const ROLE_LABELS: Record<string, string> = {
  client: "Заказчик",
  specialist: "Специалист",
  both: "Заказчик и специалист",
};

export const REQUEST_STATUS_LABELS: Record<string, string> = {
  open: "Открыта",
  assigned: "В работе",
  completed: "Завершена",
  cancelled: "Отменена",
};

export const OFFER_STATUS_LABELS: Record<string, string> = {
  active: "Активно",
  accepted: "Принято",
  declined: "Отклонено",
  expired: "Истекло",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  in_progress: "В работе",
  completed: "Завершён",
  cancelled: "Отменён",
};
