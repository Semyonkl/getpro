import { describe, it, expect } from "vitest";
import {
  ACCEPTED_IMAGE_TYPES,
  IMAGE_ACCEPT_ATTR,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MB,
  MAX_REQUEST_IMAGES,
  REQUEST_IMAGES_BUCKET,
  imageExtension,
  isAcceptedImageType,
  requestImagePath,
  selectedImages,
  validateRequestImages,
  type ImageFileLike,
} from "@/lib/images";
import { V } from "../../helpers/validation-dict";

const img = (
  name: string,
  size = 1024,
  type = "image/jpeg"
): ImageFileLike => ({ name, size, type });

describe("images — константы", () => {
  it("лимиты совпадают с миграцией 0005 (6 файлов по 5 МБ)", () => {
    expect(MAX_REQUEST_IMAGES).toBe(6);
    expect(MAX_IMAGE_BYTES).toBe(5242880);
    expect(MAX_IMAGE_MB).toBe(5);
    expect(REQUEST_IMAGES_BUCKET).toBe("request-images");
  });

  it("accept для input перечисляет все разрешённые типы", () => {
    expect(IMAGE_ACCEPT_ATTR).toBe(ACCEPTED_IMAGE_TYPES.join(","));
    expect(IMAGE_ACCEPT_ATTR).toContain("image/jpeg");
  });
});

describe("images — isAcceptedImageType", () => {
  it("разрешённые типы проходят", () => {
    for (const type of ACCEPTED_IMAGE_TYPES) {
      expect(isAcceptedImageType(type)).toBe(true);
    }
  });

  it("прочие типы — нет", () => {
    expect(isAcceptedImageType("application/pdf")).toBe(false);
    expect(isAcceptedImageType("image/svg+xml")).toBe(false);
    expect(isAcceptedImageType("")).toBe(false);
    expect(isAcceptedImageType(null)).toBe(false);
    expect(isAcceptedImageType(undefined)).toBe(false);
  });
});

describe("images — imageExtension", () => {
  it("расширение по MIME-типу", () => {
    expect(imageExtension("image/jpeg")).toBe("jpg");
    expect(imageExtension("image/png")).toBe("png");
    expect(imageExtension("image/webp")).toBe("webp");
    expect(imageExtension("image/gif")).toBe("gif");
  });

  it("неизвестный тип → bin", () => {
    expect(imageExtension("application/pdf")).toBe("bin");
    expect(imageExtension(null)).toBe("bin");
    expect(imageExtension(undefined)).toBe("bin");
  });
});

describe("images — requestImagePath", () => {
  const user = "11111111-1111-1111-1111-111111111111";
  const request = "22222222-2222-2222-2222-222222222222";

  it("путь начинается с папки владельца и заявки", () => {
    expect(requestImagePath(user, request, 0, "image/png")).toBe(
      `${user}/${request}/0.png`
    );
  });

  it("индекс различает файлы одной заявки", () => {
    expect(requestImagePath(user, request, 2, "image/jpeg")).toBe(
      `${user}/${request}/2.jpg`
    );
  });

  it("подходит под constraint requests_images_valid (0005)", () => {
    const path = requestImagePath(user, request, 1, "image/webp");
    expect(path.startsWith(`${user}/${request}/`)).toBe(true);
  });
});

describe("images — selectedImages", () => {
  it("отбрасывает пустые File незаполненного input", () => {
    expect(selectedImages([img("a.jpg"), img("", 0)])).toEqual([img("a.jpg")]);
  });

  it("пустой список остаётся пустым", () => {
    expect(selectedImages([])).toEqual([]);
  });
});

describe("images — validateRequestImages", () => {
  it("пустой выбор допустим — фото необязательны", () => {
    const out = validateRequestImages([], V);
    expect(out).toEqual({ ok: true, files: [] });
  });

  it("корректный набор проходит и очищается от пустых файлов", () => {
    const out = validateRequestImages([img("a.jpg"), img("", 0)], V);
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.files).toEqual([img("a.jpg")]);
  });

  it("ровно MAX_REQUEST_IMAGES ещё можно", () => {
    const files = Array.from({ length: MAX_REQUEST_IMAGES }, (_, i) =>
      img(`${i}.jpg`)
    );
    expect(validateRequestImages(files, V).ok).toBe(true);
  });

  it("на один файл больше — ошибка с лимитом в тексте", () => {
    const files = Array.from({ length: MAX_REQUEST_IMAGES + 1 }, (_, i) =>
      img(`${i}.jpg`)
    );
    const out = validateRequestImages(files, V);
    expect(out).toEqual({
      ok: false,
      error: `ERR_TOO_MANY_IMAGES:${MAX_REQUEST_IMAGES}`,
    });
  });

  it("пустые файлы не съедают лимит", () => {
    const files = [
      ...Array.from({ length: MAX_REQUEST_IMAGES }, (_, i) => img(`${i}.jpg`)),
      img("", 0),
    ];
    expect(validateRequestImages(files, V).ok).toBe(true);
  });

  it("неподдерживаемый тип отклоняется с именем файла", () => {
    const out = validateRequestImages(
      [img("plan.pdf", 2048, "application/pdf")],
      V
    );
    expect(out).toEqual({ ok: false, error: "ERR_IMAGE_TYPE:plan.pdf" });
  });

  it("файл ровно в лимит размера проходит", () => {
    expect(validateRequestImages([img("big.jpg", MAX_IMAGE_BYTES)], V).ok).toBe(
      true
    );
  });

  it("файл сверх лимита отклоняется с именем и размером", () => {
    const out = validateRequestImages(
      [img("huge.jpg", MAX_IMAGE_BYTES + 1)], V
    );
    expect(out).toEqual({
      ok: false,
      error: `ERR_IMAGE_BIG:huge.jpg:${MAX_IMAGE_MB}`,
    });
  });

  it("тип проверяется раньше размера", () => {
    const out = validateRequestImages(
      [img("huge.pdf", MAX_IMAGE_BYTES + 1, "application/pdf")],
      V
    );
    expect(out).toEqual({ ok: false, error: "ERR_IMAGE_TYPE:huge.pdf" });
  });

  it("сообщение относится к первому проблемному файлу", () => {
    const out = validateRequestImages(
      [img("ok.png", 1024, "image/png"), img("bad.txt", 1024, "text/plain")],
      V
    );
    expect(out).toEqual({ ok: false, error: "ERR_IMAGE_TYPE:bad.txt" });
  });
});
