"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/provider";

/** Отображение рейтинга звёздами (только чтение). */
export function RatingStars({
  value,
  count,
  size = 16,
  className,
}: {
  value: number;
  count?: number;
  size?: number;
  className?: string;
}) {
  const { dict } = useI18n();
  const rounded = Math.round(value);
  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            width={size}
            height={size}
            className={
              i <= rounded
                ? "fill-warning text-warning"
                : "text-muted-foreground/40"
            }
          />
        ))}
      </div>
      {value > 0 && (
        <span className="text-sm font-medium text-foreground">
          {value.toFixed(1)}
        </span>
      )}
      {typeof count === "number" && (
        <span className="text-xs text-muted-foreground">
          {count > 0 ? `(${count})` : dict.common.noReviews}
        </span>
      )}
    </div>
  );
}
