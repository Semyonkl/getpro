"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { createOffer, type OfferState } from "@/app/offers/actions";
import { fmt } from "@/lib/i18n/config";
import { currencySymbol } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Форма подачи предложения специалистом. */
export function OfferForm({ requestId }: { requestId: string }) {
  const { locale, country, dict } = useI18n();
  const [state, formAction, pending] = useActionState<OfferState, FormData>(
    createOffer,
    {}
  );

  if (state.success) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success">
        <CheckCircle2 className="h-5 w-5" />
        {dict.offerForm.success}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="request_id" value={requestId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="price">
            {fmt(dict.offerForm.price, {
              currency: currencySymbol(country, locale),
            })}
          </Label>
          <Input
            id="price"
            name="price"
            type="number"
            min={0}
            required
            placeholder="3000"
          />
        </div>
        <div>
          <Label htmlFor="valid_until">{dict.offerForm.validUntil}</Label>
          <Input
            id="valid_until"
            name="valid_until"
            type="datetime-local"
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="message">{dict.offerForm.message}</Label>
        <Textarea
          id="message"
          name="message"
          placeholder={dict.offerForm.messagePlaceholder}
        />
      </div>
      {state.error && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? dict.offerForm.sending : dict.offerForm.submit}
      </Button>
    </form>
  );
}
