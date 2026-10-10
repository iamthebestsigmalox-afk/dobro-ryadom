"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-page flex flex-1 flex-col items-center justify-center py-24 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
        <TriangleAlert className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold text-fg">{t.errorPage.title}</h1>
      <p className="mt-3 max-w-md text-muted">{t.errorPage.text}</p>
      <Button className="mt-8" onClick={reset}>
        {t.common.tryAgain}
      </Button>
    </div>
  );
}
