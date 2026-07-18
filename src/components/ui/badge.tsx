import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "default" | "success" | "warning" | "danger" | "muted" | "primary";

const tones: Record<Tone, string> = {
  default: "bg-secondary text-secondary-foreground",
  primary: "bg-primary/10 text-primary",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
  muted: "bg-muted text-muted-foreground",
};

export function Badge({
  tone = "default",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

/** Сопоставление статусов заявки/предложения/заказа с тоном бейджа. */
export function statusTone(status: string): Tone {
  switch (status) {
    case "open":
    case "active":
      return "success";
    case "assigned":
    case "in_progress":
      return "primary";
    case "accepted":
    case "completed":
      return "success";
    case "declined":
    case "expired":
    case "cancelled":
      return "muted";
    default:
      return "default";
  }
}
