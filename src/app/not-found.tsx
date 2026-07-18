import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <div className="text-6xl font-extrabold text-primary">404</div>
      <h1 className="mt-4 text-2xl font-bold">Страница не найдена</h1>
      <p className="mt-2 text-muted-foreground">
        Возможно, ссылка устарела или страница была удалена.
      </p>
      <Link href="/" className="mt-6">
        <Button>На главную</Button>
      </Link>
    </div>
  );
}
