"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/admin/current";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS, type Plan } from "@/lib/plans";

const REQUEST_STATUSES = ["new", "contacted", "done", "dismissed"] as const;
type RequestStatus = (typeof REQUEST_STATUSES)[number];

export async function setUserPlan(formData: FormData) {
  await requireAdmin();
  const locale = await getLocale();

  const userId = String(formData.get("userId") ?? "");
  const plan = String(formData.get("plan") ?? "");
  if (!userId || !PLANS.includes(plan as Plan)) {
    redirect({ href: "/admin?error=1", locale });
    return;
  }

  const admin = createAdminClient();
  await admin.from("profiles").update({ plan }).eq("id", userId);

  redirect({ href: "/admin?saved=1", locale });
}

export async function updatePlanRequestStatus(formData: FormData) {
  await requireAdmin();
  const locale = await getLocale();

  const requestId = String(formData.get("requestId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!requestId || !REQUEST_STATUSES.includes(status as RequestStatus)) {
    redirect({ href: "/admin?error=1", locale });
    return;
  }

  const admin = createAdminClient();
  await admin.from("plan_requests").update({ status }).eq("id", requestId);

  redirect({ href: "/admin?saved=1", locale });
}
