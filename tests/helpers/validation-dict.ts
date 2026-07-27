import type { Dictionary } from "@/lib/i18n/dictionaries";

// Минимальный словарь сообщений валидации: тесты сверяют, что схема
// возвращает именно наши тексты, поэтому используем узнаваемые маркеры.
export const V: Dictionary["validation"] = {
  invalidEmail: "ERR_EMAIL",
  minPassword: "ERR_PASSWORD",
  enterName: "ERR_NAME",
  titleMin: "ERR_TITLE",
  descriptionMin: "ERR_DESC",
  priceNegative: "ERR_PRICE",
  validUntilRequired: "ERR_VALID_UNTIL",
  tooManyImages: "ERR_TOO_MANY_IMAGES:{max}",
  imageTooLarge: "ERR_IMAGE_BIG:{name}:{size}",
  imageType: "ERR_IMAGE_TYPE:{name}",
} as Dictionary["validation"];
