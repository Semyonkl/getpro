// Переписка заказчика и специалиста: стадии диалога и фильтр контактов.
//
// Чистая логика — используется и на клиенте (мгновенная ошибка в форме),
// и в server action (авторитетная проверка перед вставкой). Тот же алгоритм
// продублирован в SQL (миграция 0006: thread_stage, contains_contact_info,
// looks_like_phone, mentions_contact_intent) — меняешь один, меняй оба.
//
// Зачем дублировать: server action можно обойти прямым POST в PostgREST,
// поэтому запрет на контакты обязан жить в БД. TS-версия нужна для понятной
// ошибки в интерфейсе и корректных пустых состояний — как с can_serve_category
// в lib/skills.ts.

import { fmt } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type {
  Conversation,
  OfferStatus,
  OrderStatus,
  RequestStatus,
  ThreadStage,
} from "@/lib/types";

type V = Dictionary["validation"];

/** Лимит длины сообщения. Продублирован в constraint messages_body_length. */
export const MAX_MESSAGE_LENGTH = 2000;

/** Сколько цифр подряд считаем номером телефона. */
export const PHONE_DIGIT_THRESHOLD = 7;

// ---------- Стадия диалога ---------------------------------------------------

/**
 * Стадия пары (заявка, специалист). Повторяет SQL-функцию `thread_stage`:
 *  * `order`     — по паре есть заказ (не отменённый): контакты уже раскрыты;
 *  * `pre_order` — заявка открыта и предложение активно: фильтр контактов;
 *  * `closed`    — всё остальное: только чтение.
 */
export function threadStage(input: {
  requestStatus?: RequestStatus | null;
  offerStatus?: OfferStatus | null;
  orderStatus?: OrderStatus | null;
}): ThreadStage {
  if (input.orderStatus && input.orderStatus !== "cancelled") return "order";
  if (input.requestStatus === "open" && input.offerStatus === "active") {
    return "pre_order";
  }
  return "closed";
}

/** Можно ли писать в диалог на этой стадии. */
export const canWriteInStage = (stage: ThreadStage): boolean =>
  stage === "pre_order" || stage === "order";

/** Раскрыты ли контакты: после принятия предложения фильтр снимается. */
export const contactsAllowedInStage = (stage: ThreadStage): boolean =>
  stage === "order";

/** Есть ли в диалоге непрочитанное для этого пользователя. */
export function hasUnread(
  conversation: Pick<
    Conversation,
    | "client_id"
    | "specialist_id"
    | "last_message_at"
    | "last_sender_id"
    | "client_last_read_at"
    | "specialist_last_read_at"
  >,
  viewerId: string
): boolean {
  const { last_message_at, last_sender_id } = conversation;
  if (!last_message_at) return false;
  if (last_sender_id === viewerId) return false;

  const asClient = conversation.client_id === viewerId;
  const asSpecialist = conversation.specialist_id === viewerId;
  if (!asClient && !asSpecialist) return false;

  const readAt = asClient
    ? conversation.client_last_read_at
    : conversation.specialist_last_read_at;

  if (!readAt) return true;
  return new Date(last_message_at) > new Date(readAt);
}

// ---------- Фильтр контактов -------------------------------------------------

export type ContactKind = "email" | "link" | "messenger" | "handle" | "phone";

/** Названия мессенджеров и соцсетей. Список синхронен с 0006. */
export const MESSENGER_WORDS = [
  "t.me",
  "wa.me",
  "whatsapp",
  "telegram",
  "viber",
  "signal",
  "skype",
  "zoom",
  "messenger",
  "instagram",
  "facebook",
  "imessage",
  "ватсап",
  "вотсап",
  "вацап",
  "воцап",
  "телеграм",
  "телеграмм",
  "телега",
  "вайбер",
  "скайп",
  "инстаграм",
  "фейсбук",
  "וואטסאפ",
  "ווטסאפ",
  "טלגרם",
  "טלגראם",
  "וייבר",
  "סקייפ",
  "אינסטגרם",
  "פייסבוק",
] as const;

/** Домены верхнего уровня, по которым узнаём голую ссылку. */
const TLDS = [
  "com",
  "net",
  "org",
  "io",
  "me",
  "co",
  "ru",
  "il",
  "info",
  "biz",
  "site",
  "link",
  "xyz",
  "app",
] as const;

// Цифры других письменностей: арабо-индийские, персидские, полноширинные.
// Без нормализации «٠٥٠…» проехало бы мимо любой проверки.
const FOREIGN_DIGITS = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹０１２３４５６７８９";

const EMAIL_RE = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/u;
const SCHEME_RE = /(?:https?:\/\/|www\.)/;
// После домена требуем пробел, знак препинания или конец строки: иначе
// «finished.Meet» и «done.Co-owner» читались бы как ссылки.
const DOMAIN_RE = new RegExp(
  `[\\p{L}\\p{N}-]{2,}\\.(?:${TLDS.join("|")})(?:[\\s,;:!?)\\]/]|$)`,
  "u"
);
const MESSENGER_RE = new RegExp(
  MESSENGER_WORDS.map((w) => w.replace(/\./g, "\\.")).join("|"),
  "u"
);
const HANDLE_RE = /(?:^|\s)@[\p{L}\p{N}_.]{3,}/u;

// Даты и время выбрасываем до поиска телефона: в «28.07.2026» восемь цифр.
// Шаблон намеренно узкий: «123-45-67» — это часть номера, а не дата, поэтому
// первая группа в d.m.y — не длиннее двух цифр, а короткая форма («12.07»)
// принимает только точку и слэш.
const DATE_RE =
  /\b(?:\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./]\d{1,2})\b/g;
const TIME_RE = /\b\d{1,2}:\d{2}(?::\d{2})?\b/g;
// Последовательность цифр с телефонными разделителями.
const PHONE_RUN_RE = /[+(]?\d[\d\s\-().+]{5,}\d/g;
// Целиком разряды тысяч («1 000 000», «1,250,000») — это цена, не телефон.
const THOUSANDS_RE = /^\d{1,3}(?:[\s,]\d{3})+$/;

const CONTACT_INTENT_RE =
  /phone|mobile|cell|call me|text me|dm me|off\s?-?platform|телефон|номер|позвон|перезвон|наберу|набери|напиши мне|в личк|мимо сайта|טלפון|נייד|תתקשר|להתקשר|מספר/u;

/** Нижний регистр + цифры других письменностей в ASCII. */
export function normalizeForContacts(text: string): string {
  let out = "";
  for (const ch of text.toLowerCase()) {
    const foreign = FOREIGN_DIGITS.indexOf(ch);
    out += foreign === -1 ? ch : String(foreign % 10);
  }
  return out;
}

/**
 * Похоже ли на номер телефона: 7+ цифр в последовательности, разделённой
 * пробелами, дефисами, скобками, точками или плюсом.
 *
 * Известное ограничение (то же в SQL): «050 123 456» — три группы по три —
 * неотличимо от разрядов тысяч и проходит. Любой дефис, плюс или скобка
 * ломает эту форму, и номер снова определяется.
 */
export function looksLikePhone(text: string): boolean {
  const t = normalizeForContacts(text)
    .replace(DATE_RE, " ")
    .replace(TIME_RE, " ");

  for (const match of t.matchAll(PHONE_RUN_RE)) {
    const run = match[0].trim();
    if (THOUSANDS_RE.test(run)) continue;
    if (run.replace(/\D/g, "").length >= PHONE_DIGIT_THRESHOLD) return true;
  }
  return false;
}

/**
 * Что в тексте похоже на контакт. Порядок проверок совпадает с SQL-функцией
 * `contains_contact_info`; e-mail проверяется раньше @ника не случайно.
 */
export function detectContacts(text: string): ContactKind[] {
  const t = normalizeForContacts(text);
  const kinds: ContactKind[] = [];

  if (EMAIL_RE.test(t)) kinds.push("email");
  if (SCHEME_RE.test(t) || DOMAIN_RE.test(t)) kinds.push("link");
  if (MESSENGER_RE.test(t)) kinds.push("messenger");
  if (!kinds.includes("email") && HANDLE_RE.test(t)) kinds.push("handle");
  if (looksLikePhone(t)) kinds.push("phone");

  return kinds;
}

/** Есть ли в тексте контактные данные (жёсткая блокировка). */
export const containsContactInfo = (text: string): boolean =>
  detectContacts(text).length > 0;

/**
 * Мягкий сигнал: контактов нет, но речь явно о них («позвони», «мой номер»).
 * Сообщение не блокируется — в БД такие помечаются flagged, а в форме
 * показывается подсказка, что контакты откроются сами.
 */
export const mentionsContactIntent = (text: string): boolean =>
  CONTACT_INTENT_RE.test(normalizeForContacts(text));

// ---------- Проверка сообщения ----------------------------------------------

export type MessageCheck =
  | { ok: true; body: string }
  | { ok: false; error: string };

/**
 * Проверяет сообщение перед отправкой: непустое, в лимите длины и без
 * контактов, если те ещё запрещены. Сообщения об ошибках — из словаря
 * пользователя, как в zod-схемах и в lib/images.ts.
 */
export function checkMessageBody(
  text: string | null | undefined,
  v: V,
  options: { contactsAllowed?: boolean } = {}
): MessageCheck {
  const body = (text ?? "").trim();

  if (!body) return { ok: false, error: v.messageEmpty };
  if (body.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: fmt(v.messageTooLong, { max: MAX_MESSAGE_LENGTH }),
    };
  }
  if (!options.contactsAllowed && containsContactInfo(body)) {
    return { ok: false, error: v.messageContacts };
  }

  return { ok: true, body };
}
