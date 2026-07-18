"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ProfileState } from "@/app/profile/actions";
import type { Profile, UserRole } from "@/lib/types";
import { CATEGORIES, CITIES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS: { value: UserRole; title: string; desc: string }[] = [
  { value: "client", title: "Заказчик", desc: "Хочу найти специалиста" },
  { value: "specialist", title: "Специалист", desc: "Хочу выполнять заказы" },
  { value: "both", title: "И то, и другое", desc: "Обе роли сразу" },
];

export function ProfileForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ProfileState, fd: FormData) => Promise<ProfileState>;
  initial?: Partial<Profile>;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(
    action,
    {}
  );
  const [role, setRole] = useState<UserRole>(initial?.role ?? "client");
  const showProfessions = role === "specialist" || role === "both";

  return (
    <form action={formAction} className="space-y-6">
      {/* Роль */}
      <div>
        <Label>Ваша роль</Label>
        <div className="grid gap-3 sm:grid-cols-3">
          {ROLE_OPTIONS.map((o) => (
            <label
              key={o.value}
              className={cn(
                "cursor-pointer rounded-lg border p-4 transition-colors",
                role === o.value
                  ? "border-primary bg-secondary"
                  : "border-border hover:border-input"
              )}
            >
              <input
                type="radio"
                name="role"
                value={o.value}
                checked={role === o.value}
                onChange={() => setRole(o.value)}
                className="sr-only"
              />
              <div className="font-semibold">{o.title}</div>
              <div className="text-sm text-muted-foreground">{o.desc}</div>
            </label>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="full_name">Имя</Label>
          <Input
            id="full_name"
            name="full_name"
            defaultValue={initial?.full_name ?? ""}
            required
          />
        </div>
        <div>
          <Label htmlFor="city">Город</Label>
          <Select id="city" name="city" defaultValue={initial?.city ?? ""}>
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
        <Label htmlFor="phone">Телефон</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          placeholder="+7 999 123-45-67"
          defaultValue={initial?.phone ?? ""}
        />
      </div>

      {showProfessions && (
        <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
          <div>
            <Label htmlFor="bio">О себе (для специалиста)</Label>
            <Textarea
              id="bio"
              name="bio"
              placeholder="Опыт, специализация, что выполняете…"
              defaultValue={initial?.bio ?? ""}
            />
          </div>
          <div>
            <Label>Профессии</Label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const checked = initial?.professions?.includes(c);
                return (
                  <label
                    key={c}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-secondary"
                  >
                    <input
                      type="checkbox"
                      name="professions"
                      value={c}
                      defaultChecked={checked}
                      className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                    />
                    {c}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {state.error && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" /> Профиль сохранён
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Сохраняем…" : submitLabel}
      </Button>
    </form>
  );
}
