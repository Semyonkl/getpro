import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { completeOnboarding } from "@/app/profile/actions";
import { ProfileForm } from "@/components/profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function OnboardingPage() {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold">Расскажите о себе</h1>
        <p className="mt-2 text-muted-foreground">
          Пара шагов, чтобы начать пользоваться GetPro.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Профиль</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={completeOnboarding}
            initial={profile ?? undefined}
            submitLabel="Продолжить"
          />
        </CardContent>
      </Card>
    </div>
  );
}
