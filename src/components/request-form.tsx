"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { createRequest, type RequestState } from "@/app/requests/actions";
import { CATEGORIES, CITIES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function RequestForm({ defaultCity }: { defaultCity?: string | null }) {
  const [state, formAction, pending] = useActionState<RequestState, FormData>(
    createRequest,
    {}
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="title">Что нужно сделать</Label>
        <Input
          id="title"
          name="title"
          placeholder="Например: заменить смеситель на кухне"
          required
          autoFocus
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Категория</Label>
          <Select id="category" name="category" required defaultValue="">
            <option value="" disabled>
              Выберите категорию
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="city">Город</Label>
          <Select id="city" name="city" defaultValue={defaultCity ?? ""}>
            <option value="">Не указан</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">Описание работы</Label>
        <Textarea
          id="description"
          name="description"
          className="min-h-[120px]"
          placeholder="Опишите задачу подробно: что, где, какие материалы, особенности…"
          required
        />
      </div>

      <div>
        <Label htmlFor="address_hint">Адрес / район (необязательно)</Label>
        <Input
          id="address_hint"
          name="address_hint"
          placeholder="Точный адрес сообщите выбранному специалисту"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="desired_time_from">Желаемое время, с</Label>
          <Input
            id="desired_time_from"
            name="desired_time_from"
            type="datetime-local"
          />
        </div>
        <div>
          <Label htmlFor="desired_time_to">Желаемое время, по</Label>
          <Input
            id="desired_time_to"
            name="desired_time_to"
            type="datetime-local"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="budget_hint">Ориентир бюджета, ₽ (необязательно)</Label>
        <Input
          id="budget_hint"
          name="budget_hint"
          type="number"
          min={0}
          placeholder="Например: 3000"
        />
      </div>

      {state.error && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Публикуем…" : "Опубликовать заявку"}
      </Button>
    </form>
  );
}
