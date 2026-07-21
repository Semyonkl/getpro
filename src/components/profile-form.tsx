"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ProfileState } from "@/app/profile/actions";
import type { Profile, UserRole } from "@/lib/types";
import { CATEGORY_KEYS, CITY_KEYS_BY_COUNTRY } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ProfileForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ProfileState, fd: FormData) => Promise<ProfileState>;
  initial?: Partial<Profile>;
  submitLabel: string;
}) {
  const { country, dict } = useI18n();
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(
    action,
    {}
  );
  const [role, setRole] = useState<UserRole>(initial?.role ?? "client");
  const showProfessions = role === "specialist" || role === "both";

  const ROLE_OPTIONS: { value: UserRole; title: string; desc: string }[] = [
    {
      value: "client",
      title: dict.roleOptions.clientTitle,
      desc: dict.roleOptions.clientDesc,
    },
    {
      value: "specialist",
      title: dict.roleOptions.specialistTitle,
      desc: dict.roleOptions.specialistDesc,
    },
    {
      value: "both",
      title: dict.roleOptions.bothTitle,
      desc: dict.roleOptions.bothDesc,
    },
  ];

  return (
    <form action={formAction} className="space-y-6">
      {/* Роль */}
      <div>
        <Label>{dict.roleOptions.title}</Label>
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
          <Label htmlFor="full_name">{dict.profile.name}</Label>
          <Input
            id="full_name"
            name="full_name"
            defaultValue={initial?.full_name ?? ""}
            required
          />
        </div>
        <div>
          <Label htmlFor="city">{dict.profile.city}</Label>
          <Select id="city" name="city" defaultValue={initial?.city ?? ""}>
            <option value="">{dict.profile.cityNone}</option>
            {CITY_KEYS_BY_COUNTRY[country].map((key) => (
              <option key={key} value={key}>
                {dict.cities[key as keyof typeof dict.cities]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="phone">{dict.profile.phone}</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          placeholder={dict.profile.phonePlaceholder}
          defaultValue={initial?.phone ?? ""}
        />
      </div>

      {showProfessions && (
        <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
          <div>
            <Label htmlFor="bio">{dict.profile.bio}</Label>
            <Textarea
              id="bio"
              name="bio"
              placeholder={dict.profile.bioPlaceholder}
              defaultValue={initial?.bio ?? ""}
            />
          </div>
          <div>
            <Label>{dict.profile.professions}</Label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_KEYS.map((c) => {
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
                    {dict.categories[c]}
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
          <CheckCircle2 className="h-4 w-4" /> {dict.profile.saved}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? dict.common.saving : submitLabel}
      </Button>
    </form>
  );
}
