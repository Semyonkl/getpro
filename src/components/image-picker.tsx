"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import {
  IMAGE_ACCEPT_ATTR,
  MAX_IMAGE_MB,
  MAX_REQUEST_IMAGES,
  selectedImages,
  validateRequestImages,
} from "@/lib/images";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Picked = { file: File; url: string };

/**
 * Выбор фотографий для заявки: превью, удаление лишнего и та же проверка
 * лимитов, что и на сервере (`validateRequestImages`). Файлы уходят обычным
 * multipart-полем формы — server action заново всё проверит.
 */
export function ImagePicker({ name = "images" }: { name?: string }) {
  const { dict } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Освобождаем object URL только при размонтировании: на каждое изменение
  // списка отзывать нельзя — ссылки ещё показываются в превью.
  const urlsRef = useRef<string[]>([]);
  useEffect(
    () => () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  /** Кладём актуальный список обратно в input — его и отправит форма. */
  function syncInput(list: Picked[]) {
    const input = inputRef.current;
    if (!input) return;
    const transfer = new DataTransfer();
    list.forEach((item) => transfer.items.add(item.file));
    input.files = transfer.files;
  }

  function commit(list: Picked[]) {
    setPicked(list);
    urlsRef.current = list.map((item) => item.url);
    syncInput(list);
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const incoming = selectedImages(Array.from(event.target.files ?? []));
    if (incoming.length === 0) {
      syncInput(picked);
      return;
    }

    const check = validateRequestImages(
      [...picked.map((item) => item.file), ...incoming],
      dict.validation
    );
    if (!check.ok) {
      setError(check.error);
      syncInput(picked); // откатываем выбор, оставляем прежний набор
      return;
    }

    setError(null);
    commit([
      ...picked,
      ...incoming.map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  }

  function remove(index: number) {
    URL.revokeObjectURL(picked[index].url);
    setError(null);
    commit(picked.filter((_, i) => i !== index));
  }

  const full = picked.length >= MAX_REQUEST_IMAGES;

  return (
    <div>
      <Label htmlFor={name}>{dict.requestForm.photos}</Label>

      <input
        ref={inputRef}
        id={name}
        name={name}
        type="file"
        multiple
        accept={IMAGE_ACCEPT_ATTR}
        onChange={handleChange}
        className="sr-only"
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={full}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" /> {dict.requestForm.addPhotos}
        </Button>
        <span className="text-xs text-muted-foreground">
          {fmt(dict.requestForm.photosHint, {
            max: MAX_REQUEST_IMAGES,
            size: MAX_IMAGE_MB,
          })}
        </span>
      </div>

      {picked.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {picked.map((item, index) => (
            <li
              key={item.url}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
            >
              {/* Превью из blob: — оптимизатор next/image с ним не работает. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.file.name}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={dict.requestForm.removePhoto}
                title={dict.requestForm.removePhoto}
                className="absolute end-1 top-1 rounded-full bg-background/85 p-1 text-foreground shadow-sm transition-opacity hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
