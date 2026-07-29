import { describe, it, expect } from "vitest";
import {
  MAX_MESSAGE_LENGTH,
  PHONE_DIGIT_THRESHOLD,
  canWriteInStage,
  checkMessageBody,
  containsContactInfo,
  contactsAllowedInStage,
  detectContacts,
  hasUnread,
  looksLikePhone,
  mentionsContactIntent,
  normalizeForContacts,
  threadStage,
} from "@/lib/messages";
import { V } from "../../helpers/validation-dict";

describe("messages — константы", () => {
  it("лимит длины совпадает с constraint messages_body_length (0006)", () => {
    expect(MAX_MESSAGE_LENGTH).toBe(2000);
  });

  it("порог цифр совпадает с looks_like_phone (0006)", () => {
    expect(PHONE_DIGIT_THRESHOLD).toBe(7);
  });
});

describe("messages — threadStage", () => {
  it("есть заказ → стадия заказа", () => {
    expect(
      threadStage({
        requestStatus: "assigned",
        offerStatus: "accepted",
        orderStatus: "in_progress",
      })
    ).toBe("order");
  });

  it("завершённый заказ остаётся стадией заказа — можно дописать после работ", () => {
    expect(
      threadStage({
        requestStatus: "completed",
        offerStatus: "accepted",
        orderStatus: "completed",
      })
    ).toBe("order");
  });

  it("отменённый заказ не даёт стадию заказа", () => {
    expect(
      threadStage({
        requestStatus: "cancelled",
        offerStatus: "declined",
        orderStatus: "cancelled",
      })
    ).toBe("closed");
  });

  it("открытая заявка с активным предложением → до заказа", () => {
    expect(
      threadStage({ requestStatus: "open", offerStatus: "active" })
    ).toBe("pre_order");
  });

  it("предложение отклонено → закрыт", () => {
    expect(
      threadStage({ requestStatus: "open", offerStatus: "declined" })
    ).toBe("closed");
  });

  it("заявка ушла другому специалисту → закрыт даже при активном предложении", () => {
    expect(
      threadStage({ requestStatus: "assigned", offerStatus: "active" })
    ).toBe("closed");
  });

  it("нет данных → закрыт", () => {
    expect(threadStage({})).toBe("closed");
    expect(
      threadStage({ requestStatus: null, offerStatus: null, orderStatus: null })
    ).toBe("closed");
  });
});

describe("messages — права по стадии", () => {
  it("писать можно до заказа и по заказу, но не в закрытом", () => {
    expect(canWriteInStage("pre_order")).toBe(true);
    expect(canWriteInStage("order")).toBe(true);
    expect(canWriteInStage("closed")).toBe(false);
  });

  it("контакты разрешены только на стадии заказа", () => {
    expect(contactsAllowedInStage("pre_order")).toBe(false);
    expect(contactsAllowedInStage("order")).toBe(true);
    expect(contactsAllowedInStage("closed")).toBe(false);
  });
});

describe("messages — hasUnread", () => {
  const CLIENT = "client-1";
  const SPECIALIST = "specialist-1";
  const conv = {
    client_id: CLIENT,
    specialist_id: SPECIALIST,
    last_message_at: "2026-07-28T10:00:00Z",
    last_sender_id: SPECIALIST,
    client_last_read_at: null as string | null,
    specialist_last_read_at: null as string | null,
  };

  it("сообщений не было → непрочитанного нет", () => {
    expect(
      hasUnread({ ...conv, last_message_at: null, last_sender_id: null }, CLIENT)
    ).toBe(false);
  });

  it("последнее сообщение своё → непрочитанного нет", () => {
    expect(hasUnread(conv, SPECIALIST)).toBe(false);
  });

  it("ни разу не открывал → непрочитанное есть", () => {
    expect(hasUnread(conv, CLIENT)).toBe(true);
  });

  it("прочитано позже сообщения → непрочитанного нет", () => {
    expect(
      hasUnread({ ...conv, client_last_read_at: "2026-07-28T11:00:00Z" }, CLIENT)
    ).toBe(false);
  });

  it("прочитано раньше сообщения → непрочитанное есть", () => {
    expect(
      hasUnread({ ...conv, client_last_read_at: "2026-07-28T09:00:00Z" }, CLIENT)
    ).toBe(true);
  });

  it("каждая сторона смотрит на свою отметку", () => {
    const fromClient = {
      ...conv,
      last_sender_id: CLIENT,
      specialist_last_read_at: "2026-07-28T09:00:00Z",
      client_last_read_at: "2026-07-28T11:00:00Z",
    };
    expect(hasUnread(fromClient, SPECIALIST)).toBe(true);
    expect(hasUnread(fromClient, CLIENT)).toBe(false);
  });

  it("посторонний не видит непрочитанного", () => {
    expect(hasUnread(conv, "someone-else")).toBe(false);
  });
});

describe("messages — normalizeForContacts", () => {
  it("приводит к нижнему регистру", () => {
    expect(normalizeForContacts("WhatsApp")).toBe("whatsapp");
  });

  it("арабо-индийские цифры становятся ASCII", () => {
    expect(normalizeForContacts("٠٥٠")).toBe("050");
  });

  it("персидские и полноширинные цифры тоже", () => {
    expect(normalizeForContacts("۰۵۰")).toBe("050");
    expect(normalizeForContacts("０５０")).toBe("050");
  });

  it("пустое значение безопасно", () => {
    expect(normalizeForContacts("")).toBe("");
  });
});

describe("messages — looksLikePhone", () => {
  it.each([
    "050-123-4567",
    "+972 50 123 4567",
    "8 (999) 123-45-67",
    "0501234567",
    "звоните 0 5 0 1 2 3 4 5 6 7",
    "١٢٣٤٥٦٧٨٩٠",
    "телефон 1234567",
    // Группы через дефис не должны приниматься за дату.
    "8-999-123-45-67",
    "123-45-67",
  ])("узнаёт номер: %s", (text) => {
    expect(looksLikePhone(text)).toBe(true);
  });

  it.each([
    "",
    "5 окон и 3 двери",
    "бюджет 5000",
    "нужно 123456 плиток",
    "смета 1 000 000",
    "смета 1,250,000",
    "срок 28.07.2026",
    "приду 12.07 в 14:30",
    "дата 2026-07-28",
    // Разделённые цифры, но их меньше порога.
    "по этажам 1 2 3 4 5 6",
  ])("не путает с обычным текстом: %s", (text) => {
    expect(looksLikePhone(text)).toBe(false);
  });

  it("порог ровно PHONE_DIGIT_THRESHOLD цифр", () => {
    expect(looksLikePhone("1".repeat(PHONE_DIGIT_THRESHOLD))).toBe(true);
    expect(looksLikePhone("1".repeat(PHONE_DIGIT_THRESHOLD - 1))).toBe(false);
  });
});

describe("messages — detectContacts", () => {
  it("чистый текст не даёт находок", () => {
    expect(detectContacts("Приду завтра в 10, инструмент свой")).toEqual([]);
    expect(containsContactInfo("Сколько будет стоить замена смесителя?")).toBe(
      false
    );
  });

  it("находит e-mail", () => {
    expect(detectContacts("пишите на ivan@example.com")).toContain("email");
  });

  it("находит ссылку и голый домен", () => {
    expect(detectContacts("смотрите https://ivan-master.ru")).toContain("link");
    expect(detectContacts("мой сайт ivan-master.ru")).toContain("link");
    expect(detectContacts("портфолио на www.ivan.co")).toContain("link");
  });

  it("находит мессенджеры на трёх языках", () => {
    expect(detectContacts("напишите в вотсап")).toContain("messenger");
    expect(detectContacts("let's move to telegram")).toContain("messenger");
    expect(detectContacts("אפשר בוואטסאפ")).toContain("messenger");
    expect(detectContacts("t.me/ivan")).toContain("messenger");
  });

  it("находит @ник", () => {
    expect(detectContacts("я @ivan_master")).toContain("handle");
  });

  it("находит телефон", () => {
    expect(detectContacts("мой номер 050-123-4567")).toContain("phone");
  });

  it("не считает ссылкой слово после точки без пробела", () => {
    expect(detectContacts("we are done.Co-owner has the keys")).toEqual([]);
    expect(detectContacts("сделал всё. приду в 9")).toEqual([]);
  });

  it("адрес с номером дома и квартиры не блокируется", () => {
    expect(containsContactInfo("Ротшильд 15, кв. 4, домофон 123")).toBe(false);
  });
});

describe("messages — mentionsContactIntent", () => {
  it.each([
    "какой у вас номер?",
    "позвоните мне вечером",
    "call me after 6",
    "מה הטלפון שלך?",
  ])("узнаёт разговор про контакты: %s", (text) => {
    expect(mentionsContactIntent(text)).toBe(true);
  });

  it("обычное сообщение — не сигнал", () => {
    expect(mentionsContactIntent("Приду завтра, всё принесу")).toBe(false);
  });
});

describe("messages — checkMessageBody", () => {
  it("пустое сообщение отклоняется", () => {
    expect(checkMessageBody("", V)).toEqual({ ok: false, error: V.messageEmpty });
    expect(checkMessageBody("   \n ", V)).toEqual({
      ok: false,
      error: V.messageEmpty,
    });
    expect(checkMessageBody(null, V)).toEqual({
      ok: false,
      error: V.messageEmpty,
    });
  });

  it("обычное сообщение проходит и обрезается по краям", () => {
    expect(checkMessageBody("  когда удобно?  ", V)).toEqual({
      ok: true,
      body: "когда удобно?",
    });
  });

  it("сообщение ровно в лимит проходит", () => {
    const out = checkMessageBody("x".repeat(MAX_MESSAGE_LENGTH), V);
    expect(out.ok).toBe(true);
  });

  it("сверх лимита отклоняется с максимумом в тексте", () => {
    const out = checkMessageBody("x".repeat(MAX_MESSAGE_LENGTH + 1), V);
    expect(out).toEqual({
      ok: false,
      error: `ERR_MSG_LONG:${MAX_MESSAGE_LENGTH}`,
    });
  });

  it("до заказа контакты блокируются", () => {
    expect(checkMessageBody("звоните 050-123-4567", V)).toEqual({
      ok: false,
      error: V.messageContacts,
    });
  });

  it("после принятия предложения те же контакты проходят", () => {
    const out = checkMessageBody("звоните 050-123-4567", V, {
      contactsAllowed: true,
    });
    expect(out).toEqual({ ok: true, body: "звоните 050-123-4567" });
  });

  it("длина проверяется раньше контактов", () => {
    const out = checkMessageBody(
      "050-123-4567 " + "x".repeat(MAX_MESSAGE_LENGTH),
      V
    );
    expect(out).toEqual({
      ok: false,
      error: `ERR_MSG_LONG:${MAX_MESSAGE_LENGTH}`,
    });
  });
});
