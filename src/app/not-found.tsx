import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { dict } = await getI18n();

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <div className="text-6xl font-extrabold text-primary">404</div>
      <h1 className="mt-4 text-2xl font-bold">{dict.errors.notFoundTitle}</h1>
      <p className="mt-2 text-muted-foreground">
        {dict.errors.notFoundMessage}
      </p>
      <Link href="/" className="mt-6">
        <Button>{dict.errors.goHome}</Button>
      </Link>
    </div>
  );
}
