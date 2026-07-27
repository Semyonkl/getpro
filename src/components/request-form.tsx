"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { createRequest, type RequestState } from "@/app/requests/actions";
import { CATEGORY_KEYS, CITY_KEYS_BY_COUNTRY, fmt } from "@/lib/i18n/config";
import { currencySymbol } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { ImagePicker } from "@/components/image-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function RequestForm({ defaultCity }: { defaultCity?: string | null }) {
  const { locale, country, dict } = useI18n();
  const [state, formAction, pending] = useActionState<RequestState, FormData>(
    createRequest,
    {}
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="title">{dict.requestForm.titleLabel}</Label>
        <Input
          id="title"
          name="title"
          placeholder={dict.requestForm.titlePlaceholder}
          required
          autoFocus
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">{dict.requestForm.category}</Label>
          <Select id="category" name="category" required defaultValue="">
            <option value="" disabled>
              {dict.requestForm.selectCategory}
            </option>
            {CATEGORY_KEYS.map((key) => (
              <option key={key} value={key}>
                {dict.categories[key]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="city">{dict.requestForm.city}</Label>
          <Select id="city" name="city" defaultValue={defaultCity ?? ""}>
            <option value="">{dict.requestForm.cityNone}</option>
            {CITY_KEYS_BY_COUNTRY[country].map((key) => (
              <option key={key} value={key}>
                {dict.cities[key as keyof typeof dict.cities]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">{dict.requestForm.description}</Label>
        <Textarea
          id="description"
          name="description"
          className="min-h-[120px]"
          placeholder={dict.requestForm.descriptionPlaceholder}
          required
        />
      </div>

      <ImagePicker />

      <div>
        <Label htmlFor="address_hint">{dict.requestForm.addressHint}</Label>
        <Input
          id="address_hint"
          name="address_hint"
          placeholder={dict.requestForm.addressHintPlaceholder}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="desired_time_from">{dict.requestForm.timeFrom}</Label>
          <Input
            id="desired_time_from"
            name="desired_time_from"
            type="datetime-local"
          />
        </div>
        <div>
          <Label htmlFor="desired_time_to">{dict.requestForm.timeTo}</Label>
          <Input
            id="desired_time_to"
            name="desired_time_to"
            type="datetime-local"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="budget_hint">
          {fmt(dict.requestForm.budgetHint, {
            currency: currencySymbol(country, locale),
          })}
        </Label>
        <Input
          id="budget_hint"
          name="budget_hint"
          type="number"
          min={0}
          placeholder={dict.requestForm.budgetPlaceholder}
        />
      </div>

      {state.error && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? dict.requestForm.publishing : dict.requestForm.publish}
      </Button>
    </form>
  );
}
