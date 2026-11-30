import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Shown in place of a Pro+/Business-only feature when the business is on Free. */
export function LockedFeature({ description }: { description: string }) {
  const t = useTranslations("plans");

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
        <div className="flex size-10 items-center justify-center rounded-full bg-muted">
          <Lock className="size-5 text-muted-foreground" aria-hidden="true" />
        </div>
        <p className="font-medium">{t("locked.title")}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
        <Button asChild size="sm">
          <Link href="/settings/plan">{t("locked.cta")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
