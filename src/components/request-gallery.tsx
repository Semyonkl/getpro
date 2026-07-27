import Image from "next/image";
import { fmt } from "@/lib/i18n/config";

/**
 * Фотографии заявки. На вход приходят уже подписанные ссылки
 * (`signRequestImages`) — бакет приватный, прямых URL у файлов нет.
 * `unoptimized`: ссылка живёт час и у каждой свой токен, оптимизатору
 * next/image кэшировать нечего.
 */
export function RequestGallery({
  urls,
  altTemplate,
}: {
  urls: string[];
  altTemplate: string;
}) {
  if (urls.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {urls.map((url, index) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="relative block aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted transition-opacity hover:opacity-90"
        >
          <Image
            src={url}
            alt={fmt(altTemplate, { n: index + 1 })}
            fill
            unoptimized
            sizes="(min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
        </a>
      ))}
    </div>
  );
}
