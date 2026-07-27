// Фотографии к заявке: лимиты, пути в Storage и проверка выбранных файлов.
//
// Чистая логика — используется и на клиенте (мгновенная ошибка в форме),
// и в server action (авторитетная проверка перед загрузкой). Те же лимиты
// продублированы в БД: бакет `request-images` и constraint
// `requests_images_valid` (миграция 0005).

import { fmt } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type V = Dictionary["validation"];

/** Приватный бакет Supabase Storage с фотографиями заявок. */
export const REQUEST_IMAGES_BUCKET = "request-images";

/** Сколько снимков можно приложить к одной заявке. */
export const MAX_REQUEST_IMAGES = 6;

/** Ограничение на размер одного файла. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_MB = MAX_IMAGE_BYTES / (1024 * 1024);

/** Форматы, которые принимает бакет (см. allowed_mime_types в 0005). */
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;
export type AcceptedImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

/** Значение для атрибута accept у input[type=file]. */
export const IMAGE_ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(",");

const EXTENSIONS: Record<AcceptedImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Минимум, который нужен от файла: и `File`, и тестовый объект подходят. */
export interface ImageFileLike {
  name: string;
  size: number;
  type: string;
}

export const isAcceptedImageType = (
  type: string | null | undefined
): type is AcceptedImageType =>
  !!type && (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(type);

/** Расширение файла по MIME-типу; для неизвестного типа — "bin". */
export const imageExtension = (type: string | null | undefined): string =>
  isAcceptedImageType(type) ? EXTENSIONS[type] : "bin";

/**
 * Путь объекта в бакете: `{client_id}/{request_id}/{index}.{ext}`.
 * Первый сегмент проверяет политика загрузки, второй — политика чтения
 * и constraint `requests_images_valid` (миграция 0005).
 */
export const requestImagePath = (
  userId: string,
  requestId: string,
  index: number,
  type: string
): string => `${userId}/${requestId}/${index}.${imageExtension(type)}`;

/**
 * Пустой input[type=file] браузер отправляет как File с нулевым размером —
 * такие «файлы» не считаются выбранными.
 */
export const selectedImages = <T extends ImageFileLike>(
  files: readonly T[]
): T[] => files.filter((f) => f.size > 0);

export type ImagesCheck<T> = { ok: true; files: T[] } | { ok: false; error: string };

/**
 * Проверяет набор снимков: количество, размер и тип каждого.
 * Сообщения берутся из словаря пользователя, как и в zod-схемах.
 */
export function validateRequestImages<T extends ImageFileLike>(
  files: readonly T[],
  v: V
): ImagesCheck<T> {
  const picked = selectedImages(files);

  if (picked.length > MAX_REQUEST_IMAGES) {
    return { ok: false, error: fmt(v.tooManyImages, { max: MAX_REQUEST_IMAGES }) };
  }

  for (const file of picked) {
    if (!isAcceptedImageType(file.type)) {
      return { ok: false, error: fmt(v.imageType, { name: file.name }) };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: fmt(v.imageTooLarge, { name: file.name, size: MAX_IMAGE_MB }),
      };
    }
  }

  return { ok: true, files: picked };
}
