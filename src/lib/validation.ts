import { z } from "zod";
import { CATEGORIES } from "./constants";

export const loginSchema = z.object({
  email: z.string().email("Введите корректный email"),
  password: z.string().min(6, "Минимум 6 символов"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = loginSchema.extend({
  full_name: z.string().min(2, "Введите имя"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const onboardingSchema = z.object({
  role: z.enum(["client", "specialist", "both"]),
  full_name: z.string().min(2, "Введите имя"),
  city: z.string().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  professions: z.array(z.enum(CATEGORIES)).optional(),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const requestSchema = z.object({
  title: z.string().min(4, "Опишите задачу кратко (мин. 4 символа)"),
  description: z.string().min(10, "Опишите задачу подробнее (мин. 10 символов)"),
  category: z.enum(CATEGORIES),
  city: z.string().optional(),
  address_hint: z.string().optional(),
  desired_time_from: z.string().optional(),
  desired_time_to: z.string().optional(),
  budget_hint: z.coerce.number().min(0).optional(),
});
export type RequestInput = z.infer<typeof requestSchema>;

export const offerSchema = z.object({
  price: z.coerce.number().min(0, "Цена не может быть отрицательной"),
  message: z.string().max(1000).optional(),
  valid_until: z.string().min(1, "Укажите срок действия предложения"),
});
export type OfferInput = z.infer<typeof offerSchema>;

export const reviewSchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  comment: z.string().max(1000).optional(),
});
export type ReviewInput = z.infer<typeof reviewSchema>;
