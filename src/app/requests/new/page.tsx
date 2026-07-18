import { requireProfile } from "@/lib/auth";
import { RequestForm } from "@/components/request-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NewRequestPage() {
  const profile = await requireProfile();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Новая заявка</h1>
        <p className="mt-1 text-muted-foreground">
          Опишите задачу — специалисты пришлют предложения.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Детали работы</CardTitle>
        </CardHeader>
        <CardContent>
          <RequestForm defaultCity={profile.city} />
        </CardContent>
      </Card>
    </div>
  );
}
