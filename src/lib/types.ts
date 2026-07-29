// Типы предметной области, соответствующие схеме БД (supabase/migrations/0001_init.sql).

export type UserRole = "client" | "specialist" | "both";
export type RequestStatus = "open" | "assigned" | "completed" | "cancelled";
export type OfferStatus = "active" | "accepted" | "declined" | "expired";
export type OrderStatus = "in_progress" | "completed" | "cancelled";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  city: string | null;
  bio: string | null;
  professions: string[];
  rating_avg: number;
  rating_count: number;
  created_at: string;
}

export interface Request {
  id: string;
  client_id: string;
  title: string;
  description: string;
  category: string;
  city: string | null;
  address_hint: string | null;
  desired_time_from: string | null;
  desired_time_to: string | null;
  budget_hint: number | null;
  /**
   * Пути объектов в приватном бакете `request-images` (миграция 0005).
   * Наружу отдаются только подписанные ссылки — см. `signRequestImages`.
   */
  images: string[];
  status: RequestStatus;
  created_at: string;
}

export interface Offer {
  id: string;
  request_id: string;
  specialist_id: string;
  price: number;
  message: string;
  valid_until: string;
  status: OfferStatus;
  created_at: string;
}

export interface Order {
  id: string;
  request_id: string;
  offer_id: string;
  client_id: string;
  specialist_id: string;
  agreed_price: number;
  status: OrderStatus;
  created_at: string;
  completed_at: string | null;
}

export interface Review {
  id: string;
  order_id: string;
  author_id: string;
  target_specialist_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

/**
 * Публичная проекция профиля — представление `public_profiles`
 * (см. supabase/migrations/0004). Контактов здесь нет по построению:
 * телефона нет вовсе, `display_name` — маскированное имя («Иван П.»).
 * Всё, что показывается посторонним, читается ТОЛЬКО из этого типа.
 */
export interface PublicProfile {
  id: string;
  role: UserRole;
  display_name: string;
  avatar_url: string | null;
  city: string | null;
  bio: string | null;
  professions: string[];
  rating_avg: number;
  rating_count: number;
  created_at: string;
}

/**
 * Стадия диалога (миграция 0006, функция `thread_stage`):
 *  * `pre_order` — заявка открыта и предложение активно: контакты запрещены;
 *  * `order`     — по паре есть заказ: контакты уже раскрыты, фильтра нет;
 *  * `closed`    — предложение отклонено или заявка закрыта: только чтение.
 */
export type ThreadStage = "pre_order" | "order" | "closed";

/** Диалог по паре (заявка, специалист). См. миграцию 0006. */
export interface Conversation {
  id: string;
  request_id: string;
  specialist_id: string;
  client_id: string;
  last_message_at: string | null;
  last_sender_id: string | null;
  client_last_read_at: string | null;
  specialist_last_read_at: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  /** Выставляет триггер в БД: «контактов нет, но речь о них». */
  flagged: boolean;
  created_at: string;
}

// Составные типы с присоединёнными данными.
export type OfferWithSpecialist = Offer & { specialist: PublicProfile | null };
export type RequestWithClient = Request & { client: Profile };
export type ReviewWithAuthor = Review & { author: PublicProfile | null };

/**
 * Диалог со всем, что нужно списку входящих. Собеседник — из
 * `public_profiles`: до принятия предложения его настоящего имени
 * и телефона знать нельзя (правило 0004).
 */
export type ConversationWithContext = Conversation & {
  request: Pick<Request, "id" | "title" | "category" | "status"> | null;
  peer: PublicProfile | null;
  stage: ThreadStage;
  unread: boolean;
};
