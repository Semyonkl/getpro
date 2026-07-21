import { requireProfile } from "@/lib/auth";
import { saveProfile } from "@/app/profile/actions";
import { ProfileForm } from "@/components/profile-form";
import { RatingStars } from "@/components/ui/rating-stars";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";

export default async function ProfilePage() {
  const profile = await requireProfile();
  const { dict } = await getI18n();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={profile.full_name} url={profile.avatar_url} size={64} />
        <div>
          <h1 className="text-2xl font-bold">{profile.full_name}</h1>
          <p className="text-sm text-muted-foreground">
            {dict.roles[profile.role]}
          </p>
          {(profile.role === "specialist" || profile.role === "both") && (
            <RatingStars
              value={profile.rating_avg}
              count={profile.rating_count}
              className="mt-1"
            />
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{dict.profile.editTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={saveProfile}
            initial={profile}
            submitLabel={dict.profile.save}
          />
        </CardContent>
      </Card>
    </div>
  );
}
