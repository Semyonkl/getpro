"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Что-то пошло не так</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error.message || "Произошла непредвиденная ошибка."}
      </p>
      <Button className="mt-6" onClick={reset}>
        Попробовать снова
      </Button>
    </div>
  );
}
