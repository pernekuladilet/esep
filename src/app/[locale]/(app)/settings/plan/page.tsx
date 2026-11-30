import { getTranslations } from "next-intl/server";
import { requireBusiness } from "@/lib/business/current";
import { requestPlanUpgrade } from "@/lib/plans/actions";
import { getMonthlyOperationCount } from "@/lib/transactions/limits";
import { getTodayUsage } from "@/lib/assistant/usage";
import { AI_CHAT_DAILY_LIMITS, TRANSACTION_MONTHLY_LIMITS, type Plan } from "@/lib/plans";
import { UpgradeRequestForm } from "@/components/plans/upgrade-request-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "cn";

const TIERS: Plan[] = ["free", "pro", "business"];

type Props = {
  searchParams: Promise<{ requested?: string; error?: string }>;
};

function formatLimit(limit: number | null, unlimitedLabel: string, upToLabel: (count: number) => string): string {
  return limit === null ? unlimitedLabel : upToLabel(limit);
}

export default async function MyPlanPage({ searchParams }: Props) {
  const { requested, error } = await searchParams;
  const { supabase, business, plan } = await requireBusiness();
  const t = await getTranslations("plans");

  const operationCount = await getMonthlyOperationCount(supabase, business.id);
  const operationLimit = TRANSACTION_MONTHLY_LIMITS[plan];
  const assistantUsed = await getTodayUsage(supabase, business.id);
  const assistantLimit = AI_CHAT_DAILY_LIMITS[plan];

  const unlimited = t("unlimited");
  const nextPlan = plan === "free" ? "pro" : "business";

  return (
    <main className="mx-auto flex max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>

      {requested && <p className="rounded-lg bg-brand/10 px-3 py-2 text-sm text-brand">{t("requestForm.success")}</p>}
      {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{t("requestForm.error")}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {t("currentPlan")} <Badge variant={plan === "free" ? "outline" : "default"}>{t(`tiers.${plan}.name`)}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <p>
            {t("usage.operations")}: {operationCount} / {operationLimit === null ? unlimited : operationLimit}
          </p>
          <p>
            {t("usage.assistant")}: {assistantUsed} / {assistantLimit === null ? unlimited : assistantLimit}
          </p>
        </CardContent>
        {plan !== "business" && (
          <CardFooter>
            <UpgradeRequestForm action={requestPlanUpgrade} nextPlan={nextPlan} />
          </CardFooter>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {TIERS.map((tier) => (
          <Card key={tier} className={cn(tier === plan && "ring-2 ring-primary")}>
            <CardHeader>
              <CardTitle className="text-base">{t(`tiers.${tier}.name`)}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
              <p>
                {formatLimit(
                  TRANSACTION_MONTHLY_LIMITS[tier],
                  t("tiers.operationsUnlimited"),
                  (count) => t("tiers.operationsUpTo", { count }),
                )}
              </p>
              <p>
                {formatLimit(
                  AI_CHAT_DAILY_LIMITS[tier],
                  t("tiers.assistantUnlimited"),
                  (count) => t("tiers.assistantUpTo", { count }),
                )}
              </p>
              <p>{t(`tiers.${tier}.extra`)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
