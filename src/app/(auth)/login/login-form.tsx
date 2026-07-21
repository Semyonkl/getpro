"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { signIn, type AuthState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";

export function LoginForm({ redirect }: { redirect: string }) {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    signIn,
    {}
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{dict.auth.loginTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="redirect" value={redirect} />
          <div>
            <Label htmlFor="email">{dict.auth.email}</Label>
            <Input id="email" name="email" type="email" required autoFocus />
          </div>
          <div>
            <Label htmlFor="password">{dict.auth.password}</Label>
            <Input id="password" name="password" type="password" required />
          </div>
          {state.error && (
            <p className="flex items-center gap-2 text-sm text-danger">
              <AlertCircle className="h-4 w-4" /> {state.error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? dict.auth.loggingIn : dict.auth.login}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {dict.auth.noAccount}{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            {dict.auth.goRegister}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
