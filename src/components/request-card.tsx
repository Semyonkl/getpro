import Link from "next/link";
import { MapPin, Clock, Wallet, MessageSquare } from "lucide-react";
import type { Request } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { REQUEST_STATUS_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { formatTimeWindow, fromNow } from "@/lib/dates";

export function RequestCard({
  request,
  offersCount,
  showStatus = true,
}: {
  request: Request;
  offersCount?: number;
  showStatus?: boolean;
}) {
  return (
    <Link href={`/requests/${request.id}`}>
      <Card className="animate-in transition-shadow hover:shadow-md">
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge tone="primary">{request.category}</Badge>
              <h3 className="mt-2 font-semibold leading-tight">
                {request.title}
              </h3>
            </div>
            {showStatus && (
              <Badge tone={statusTone(request.status)}>
                {REQUEST_STATUS_LABELS[request.status]}
              </Badge>
            )}
          </div>

          <p className="line-clamp-2 text-sm text-muted-foreground">
            {request.description}
          </p>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {request.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {request.city}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatTimeWindow(
                request.desired_time_from,
                request.desired_time_to
              )}
            </span>
            {request.budget_hint != null && (
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-4 w-4" /> до{" "}
                {formatPrice(request.budget_hint)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
            <span>{fromNow(request.created_at)}</span>
            {typeof offersCount === "number" && (
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <MessageSquare className="h-3.5 w-3.5" /> {offersCount}{" "}
                предложений
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
