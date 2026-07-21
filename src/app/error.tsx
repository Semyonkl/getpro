"use client";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { dict } = useI18n();

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">{dict.errors.genericTitle}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error.message || dict.errors.genericMessage}
      </p>
      <Button className="mt-6" onClick={reset}>
        {dict.errors.retry}
      </Button>
    </div>
  );
}
