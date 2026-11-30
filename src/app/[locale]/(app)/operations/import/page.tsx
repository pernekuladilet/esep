import { getTranslations } from "next-intl/server";
import { requireBusiness } from "@/lib/business/current";
import { hasFeature } from "@/lib/plans";
import { ImportFlow } from "@/components/imports/import-flow";
import { LockedFeature } from "@/components/plans/locked-feature";

export default async function ImportStatementPage() {
  const { plan } = await requireBusiness();

  if (!hasFeature(plan, "import")) {
    const t = await getTranslations("plans");
    return (
      <main className="mx-auto flex flex-1 flex-col items-center px-4 py-10 sm:px-6">
        <LockedFeature description={t("locked.importDescription")} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex flex-1 flex-col items-center px-4 py-10 sm:px-6">
      <ImportFlow />
    </main>
  );
}
