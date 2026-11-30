"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Plan } from "@/lib/plans";

const selectClassName =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function UpgradeRequestForm({
  action,
  nextPlan,
}: {
  action: (formData: FormData) => void | Promise<void>;
  nextPlan: Extract<Plan, "pro" | "business">;
}) {
  const t = useTranslations("plans");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} size="sm">
        {t("upgradeCta")}
      </Button>
    );
  }

  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">{t("requestForm.nameLabel")}</Label>
        <Input id="name" name="name" required autoFocus />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="contact">{t("requestForm.contactLabel")}</Label>
        <Input id="contact" name="contact" placeholder={t("requestForm.contactPlaceholder")} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="requestedPlan">{t("requestForm.planLabel")}</Label>
        <select id="requestedPlan" name="requestedPlan" className={selectClassName} defaultValue={nextPlan}>
          <option value="pro">{t("tiers.pro.name")}</option>
          <option value="business">{t("tiers.business.name")}</option>
        </select>
      </div>
      <Button type="submit" className="w-full">
        {t("requestForm.submit")}
      </Button>
    </form>
  );
}
