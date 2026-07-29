import type { SupabaseClient } from "@supabase/supabase-js";
import { threadStage } from "@/lib/messages";
import type {
  Conversation,
  Offer,
  Order,
  Request,
  ThreadStage,
} from "@/lib/types";

// Контекст диалога: заявка, предложение и заказ по паре (заявка, специалист).
// Стадия считается в TS функцией threadStage — та же логика, что и в
// SQL-функции thread_stage (миграция 0006). Зовём не RPC, а обычные запросы:
// эти же строки нужны страницам (заголовок заявки, цена, id заказа), а RLS
// сама не отдаст лишнего.

export interface ThreadContext {
  request: Pick<Request, "id" | "title" | "category" | "status"> | null;
  offer: Pick<Offer, "id" | "status" | "price"> | null;
  order: Pick<Order, "id" | "status"> | null;
  stage: ThreadStage;
}

export async function loadThreadContext(
  supabase: SupabaseClient,
  requestId: string,
  specialistId: string
): Promise<ThreadContext> {
  const [{ data: requestData }, { data: offerData }, { data: orderData }] =
    await Promise.all([
      supabase
        .from("requests")
        .select("id, title, category, status")
        .eq("id", requestId)
        .maybeSingle(),
      supabase
        .from("offers")
        .select("id, status, price")
        .eq("request_id", requestId)
        .eq("specialist_id", specialistId)
        .maybeSingle(),
      supabase
        .from("orders")
        .select("id, status")
        .eq("request_id", requestId)
        .eq("specialist_id", specialistId)
        .maybeSingle(),
    ]);

  const request = requestData as ThreadContext["request"];
  const offer = offerData as ThreadContext["offer"];
  const order = orderData as ThreadContext["order"];

  return {
    request,
    offer,
    order,
    stage: threadStage({
      requestStatus: request?.status,
      offerStatus: offer?.status,
      orderStatus: order?.status,
    }),
  };
}

/**
 * Стадии сразу для списка диалогов — двумя запросами вместо 2×N.
 * Ключ карты — id диалога.
 */
export async function loadThreadStages(
  supabase: SupabaseClient,
  conversations: readonly (Pick<
    Conversation,
    "id" | "request_id" | "specialist_id"
  > & {
    request: Pick<Request, "status"> | null;
  })[]
): Promise<Map<string, ThreadStage>> {
  const stages = new Map<string, ThreadStage>();
  if (conversations.length === 0) return stages;

  const requestIds = [...new Set(conversations.map((c) => c.request_id))];
  const [{ data: offersData }, { data: ordersData }] = await Promise.all([
    supabase
      .from("offers")
      .select("request_id, specialist_id, status")
      .in("request_id", requestIds),
    supabase
      .from("orders")
      .select("request_id, specialist_id, status")
      .in("request_id", requestIds),
  ]);

  const key = (requestId: string, specialistId: string) =>
    `${requestId}:${specialistId}`;

  const offers = new Map<string, Offer["status"]>();
  for (const row of (offersData as Pick<
    Offer,
    "request_id" | "specialist_id" | "status"
  >[] | null) ?? []) {
    offers.set(key(row.request_id, row.specialist_id), row.status);
  }

  const orders = new Map<string, Order["status"]>();
  for (const row of (ordersData as Pick<
    Order,
    "request_id" | "specialist_id" | "status"
  >[] | null) ?? []) {
    orders.set(key(row.request_id, row.specialist_id), row.status);
  }

  for (const c of conversations) {
    const pair = key(c.request_id, c.specialist_id);
    stages.set(
      c.id,
      threadStage({
        requestStatus: c.request?.status,
        offerStatus: offers.get(pair),
        orderStatus: orders.get(pair),
      })
    );
  }

  return stages;
}
