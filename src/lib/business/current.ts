import { cache } from "react";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Plan } from "@/lib/plans";

export type Business = {
  id: string;
  name: string;
  type: string;
  tax_regime: string;
  tax_rate: number;
};

async function fetchPlan(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<Plan> {
  const { data: profile } = await supabase.from("profiles").select("plan").eq("id", userId).maybeSingle();
  return (profile?.plan ?? "free") as Plan;
}

/**
 * Gates every (app) page behind "signed in" + "has a business". Wrapped in
 * `cache()` so the layout and a page can both call it without doubling the
 * Supabase round trip within the same request.
 */
export const requireBusiness = cache(async () => {
  const locale = await getLocale();
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect({ href: "/login", locale });
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, name, type, tax_regime, tax_rate")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) {
    redirect({ href: "/onboarding", locale });
  }

  const plan = await fetchPlan(supabase, userData.user!.id);

  return { supabase, userId: userData.user!.id, business: business as Business, plan };
});

// Not requireBusiness() on purpose — it calls next-intl's redirect(), which
// doesn't translate into an HTTP redirect from inside a Route Handler the
// way it does from a page. This returns a plain 401/404 instead, for use
// from Route Handlers (reports download, assistant chat).
export async function requireBusinessForApi() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: 401 as const };

  const { data: business } = await supabase
    .from("businesses")
    .select("id, name, tax_regime, tax_rate")
    .eq("owner_id", userData.user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!business) return { error: 404 as const };

  const plan = await fetchPlan(supabase, userData.user.id);

  return { supabase, userId: userData.user.id, business: business as Business, plan };
}
