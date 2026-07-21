import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { completeOnboarding } from "@/app/profile/actions";
import { ProfileForm } from "@/components/profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";

export default async function OnboardingPage() {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");

  const { dict } = await getI18n();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold">{dict.onboarding.title}</h1>
        <p className="mt-2 text-muted-foreground">{dict.onboarding.lead}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{dict.onboarding.cardTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={completeOnboarding}
            initial={profile ?? undefined}
            submitLabel={dict.onboarding.submit}
          />
        </CardContent>
      </Card>
    </div>
  );
}
