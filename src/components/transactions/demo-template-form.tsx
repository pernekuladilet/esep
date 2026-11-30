import { getTranslations } from "next-intl/server";
import { seedDemoData } from "@/lib/transactions/demo-data";
import { DEMO_TEMPLATES } from "@/lib/transactions/demo-data-builder";
import { Button } from "@/components/ui/button";

const selectClassName =
  "h-8 min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

/** The "Fill with demo data" form shown on the empty dashboard/operations states — lets the owner pick which kind of business the sample data should look like. */
export async function DemoTemplateForm({ buttonLabel }: { buttonLabel: string }) {
  const t = await getTranslations("demoTemplates");

  return (
    <form action={seedDemoData} className="flex flex-wrap items-center gap-2">
      <select name="template" className={selectClassName} defaultValue="coffee">
        {DEMO_TEMPLATES.map((template) => (
          <option key={template} value={template}>
            {t(`options.${template}`)}
          </option>
        ))}
      </select>
      <Button type="submit">{buttonLabel}</Button>
    </form>
  );
}
