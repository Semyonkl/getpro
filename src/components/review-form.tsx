"use client";

import { useActionState, useState } from "react";
import { Star, AlertCircle, CheckCircle2 } from "lucide-react";
import { createReview, type ReviewState } from "@/app/orders/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";

/** Форма отзыва о специалисте (интерактивные звёзды). */
export function ReviewForm({
  orderId,
  specialistId,
}: {
  orderId: string;
  specialistId: string;
}) {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(
    createReview,
    {}
  );
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);

  if (state.success) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
        <CheckCircle2 className="h-5 w-5" /> {dict.reviewForm.thanks}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="order_id" value={orderId} />
      <input type="hidden" name="specialist_id" value={specialistId} />
      <input type="hidden" name="rating" value={rating} />
      <div>
        <Label>{dict.reviewForm.yourRating}</Label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setRating(i)}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(0)}
              aria-label={fmt(dict.reviewForm.ratingAria, { i })}
            >
              <Star
                className={cn(
                  "h-7 w-7 transition-colors",
                  i <= (hover || rating)
                    ? "fill-warning text-warning"
                    : "text-muted-foreground/40"
                )}
              />
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label htmlFor={`comment-${orderId}`}>{dict.reviewForm.comment}</Label>
        <Textarea
          id={`comment-${orderId}`}
          name="comment"
          placeholder={dict.reviewForm.commentPlaceholder}
        />
      </div>
      {state.error && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? dict.reviewForm.sending : dict.reviewForm.submit}
      </Button>
    </form>
  );
}
