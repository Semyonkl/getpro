import type { SupabaseClient } from "@supabase/supabase-js";
import { REQUEST_IMAGES_BUCKET } from "@/lib/images";

// Работа с приватным бакетом фотографий заявок (миграция 0005).
// Бакет закрыт: наружу уходят только подписанные ссылки, и подписать их
// удастся лишь тому, кого пропустила RLS-политика чтения объекта.

/** Срок жизни подписанной ссылки — час, дольше страницы всё равно не живут. */
export const IMAGE_URL_TTL_SECONDS = 60 * 60;

/**
 * Подписывает пути к фотографиям заявки. Недоступные текущему пользователю
 * объекты просто выпадают из результата — страница отрисуется без них.
 */
export async function signRequestImages(
  supabase: SupabaseClient,
  paths: readonly string[]
): Promise<string[]> {
  if (paths.length === 0) return [];

  const { data } = await supabase.storage
    .from(REQUEST_IMAGES_BUCKET)
    .createSignedUrls([...paths], IMAGE_URL_TTL_SECONDS);

  return (data ?? [])
    .filter((item) => !item.error)
    .map((item) => item.signedUrl)
    .filter((url): url is string => !!url);
}

/** Удаляет загруженные файлы — откат, если заявку сохранить не удалось. */
export async function removeRequestImages(
  supabase: SupabaseClient,
  paths: readonly string[]
): Promise<void> {
  if (paths.length === 0) return;
  await supabase.storage.from(REQUEST_IMAGES_BUCKET).remove([...paths]);
}
