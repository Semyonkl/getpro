import { requireProfile } from "@/lib/auth";
import { RequestForm } from "@/components/request-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";

export default async function NewRequestPage() {
  const { dict } = await getI18n();
  const profile = await requireProfile();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{dict.requests.newTitle}</h1>
        <p className="mt-1 text-muted-foreground">
          {dict.requests.newLead}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{dict.requests.detailsTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <RequestForm defaultCity={profile.city} />
        </CardContent>
      </Card>
    </div>
  );
}
