import { z } from "zod";
import { CATEGORY_KEYS } from "@/lib/i18n/config";
import { containsContactInfo } from "@/lib/messages";
import type { Dictionary } from "@/lib/i18n/dictionaries";

// Схемы строятся по языку пользователя: сообщения об ошибках берутся из словаря.
type V = Dictionary["validation"];

/**
 * Свободные тексты не должны становиться обходным каналом для контактов:
 * описание заявки видит каждый подходящий специалист, сообщение к предложению —
 * заказчик, bio — вообще кто угодно. Без этой проверки запрет в переписке
 * (миграция 0006) ничего не стоил бы: телефон просто переехал бы в другое поле.
 */
const noContacts = (value: string | undefined | null): boolean =>
  !value || !containsContactInfo(value);

export const loginSchema = (v: V) =>
  z.object({
    email: z.string().email(v.invalidEmail),
    password: z.string().min(6, v.minPassword),
  });
export type LoginInput = z.infer<ReturnType<typeof loginSchema>>;

export const registerSchema = (v: V) =>
  loginSchema(v).extend({
    full_name: z.string().min(2, v.enterName),
  });
export type RegisterInput = z.infer<ReturnType<typeof registerSchema>>;

export const onboardingSchema = (v: V) =>
  z.object({
    role: z.enum(["client", "specialist", "both"]),
    full_name: z.string().min(2, v.enterName),
    city: z.string().optional(),
    // Телефон — легальное поле: он приватный и раскрывается только
    // контрагенту по заказу (0004). В bio, которое видно всем, контактов быть
    // не должно.
    phone: z.string().optional(),
    bio: z.string().optional().refine(noContacts, v.contactsInText),
    professions: z.array(z.enum(CATEGORY_KEYS)).optional(),
  });
export type OnboardingInput = z.infer<ReturnType<typeof onboardingSchema>>;

export const requestSchema = (v: V) =>
  z.object({
    title: z.string().min(4, v.titleMin).refine(noContacts, v.contactsInText),
    description: z
      .string()
      .min(10, v.descriptionMin)
      .refine(noContacts, v.contactsInText),
    category: z.enum(CATEGORY_KEYS),
    city: z.string().optional(),
    address_hint: z.string().optional().refine(noContacts, v.contactsInText),
    desired_time_from: z.string().optional(),
    desired_time_to: z.string().optional(),
    budget_hint: z.coerce.number().min(0).optional(),
  });
export type RequestInput = z.infer<ReturnType<typeof requestSchema>>;

export const offerSchema = (v: V) =>
  z.object({
    price: z.coerce.number().min(0, v.priceNegative),
    message: z
      .string()
      .max(1000)
      .optional()
      .refine(noContacts, v.contactsInText),
    valid_until: z.string().min(1, v.validUntilRequired),
  });
export type OfferInput = z.infer<ReturnType<typeof offerSchema>>;

export const reviewSchema = () =>
  z.object({
    rating: z.coerce.number().min(1).max(5),
    comment: z.string().max(1000).optional(),
  });
export type ReviewInput = z.infer<ReturnType<typeof reviewSchema>>;
