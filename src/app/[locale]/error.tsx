"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { isStaleDeploymentError } from "@/lib/errors/stale-deployment";

// Catches render/action errors anywhere under a locale.
//
// "The site was updated" is shown ONLY for a stale deployment (the browser
// still has the previous build's JS, whose Server Action IDs / chunks the new
// deployment no longer has) — there a plain `reset()` would re-render the
// same stale tree, and only a real reload fetches the new bundle.
// Any other error gets a generic message with a retry, so real failures
// (e.g. a broken parser) aren't disguised as a version mismatch.
export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorBoundary");
  const stale = isStaleDeploymentError(error);

  useEffect(() => {
    console.error("[error-boundary]", error.message, error.digest ? `(digest: ${error.digest})` : "");
  }, [error]);

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Logo className="h-8 w-auto" />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          {stale ? t("title") : t("genericTitle")}
        </h1>
        <p className="text-muted-foreground">
          {stale ? t("description") : t("genericDescription")}
        </p>
      </div>
      {stale ? (
        <Button onClick={() => window.location.reload()}>{t("reloadButton")}</Button>
      ) : (
        <Button onClick={() => reset()}>{t("retryButton")}</Button>
      )}
    </main>
  );
}
