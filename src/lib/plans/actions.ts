"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireBusiness } from "@/lib/business/current";

const REQUESTABLE_PLANS = ["pro", "business"] as const;
type RequestablePlan = (typeof REQUESTABLE_PLANS)[number];

export async function requestPlanUpgrade(formData: FormData) {
  const locale = await getLocale();
  const { supabase, userId, business } = await requireBusiness();

  const name = String(formData.get("name") ?? "").trim();
  const contact = String(formData.get("contact") ?? "").trim();
  const requestedPlan = String(formData.get("requestedPlan") ?? "");

  // The <select> only offers "pro"/"business", but form data is always
  // attacker-controllable — validate it server-side rather than trusting
  // the client restricted it (same parseInput-returns-null pattern used in
  // src/lib/transactions/actions.ts).
  if (!name || !contact || !REQUESTABLE_PLANS.includes(requestedPlan as RequestablePlan)) {
    redirect({ href: "/settings/plan?error=1", locale });
    return;
  }

  const { error } = await supabase.from("plan_requests").insert({
    user_id: userId,
    business_id: business.id,
    name,
    contact,
    requested_plan: requestedPlan,
  });

  if (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[plans] requestPlanUpgrade failed:", error.message);
    }
    redirect({ href: "/settings/plan?error=1", locale });
    return;
  }

  redirect({ href: "/settings/plan?requested=1", locale });
}
