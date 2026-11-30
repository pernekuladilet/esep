import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Gates the admin panel's page render AND every admin Server Action — unlike
 * a Route Handler, a Server Action can use next-intl's redirect() the same
 * way a page can (see createTransaction/updateBusiness), so one function
 * covers both call sites instead of needing a page/API split.
 */
export async function requireAdmin() {
  const locale = await getLocale();
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  const email = userData.user?.email?.toLowerCase();

  if (!email || !adminEmails().includes(email)) {
    redirect({ href: "/dashboard", locale });
  }

  return { userId: userData.user!.id, email: email! };
}
