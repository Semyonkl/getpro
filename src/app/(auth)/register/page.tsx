"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { signUp, type AuthState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";

export default function RegisterPage() {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    signUp,
    {}
  );

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{dict.auth.registerTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div>
              <Label htmlFor="full_name">{dict.auth.name}</Label>
              <Input id="full_name" name="full_name" required autoFocus />
            </div>
            <div>
              <Label htmlFor="email">{dict.auth.email}</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div>
              <Label htmlFor="password">{dict.auth.password}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {dict.auth.minPassword}
              </p>
            </div>
            {state.error && (
              <p className="flex items-center gap-2 text-sm text-danger">
                <AlertCircle className="h-4 w-4" /> {state.error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? dict.auth.creatingAccount : dict.auth.register}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {dict.auth.haveAccount}{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              {dict.auth.goLogin}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
