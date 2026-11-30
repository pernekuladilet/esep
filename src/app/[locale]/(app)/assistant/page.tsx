import { getLocale } from "next-intl/server";
import { requireBusiness } from "@/lib/business/current";
import { getDailyLimit } from "@/lib/plans";
import { getTodayUsage } from "@/lib/assistant/usage";
import { Chat } from "@/components/assistant/chat";

export default async function AssistantPage() {
  const locale = await getLocale();
  const { supabase, business, plan } = await requireBusiness();

  const limit = getDailyLimit(plan);
  const used = await getTodayUsage(supabase, business.id);

  return (
    <main className="mx-auto flex flex-1 flex-col items-center px-4 py-8 sm:px-6">
      <Chat locale={locale} initialUsed={used} limit={limit} />
    </main>
  );
}
