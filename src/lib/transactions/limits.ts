import type { createClient } from "@/lib/supabase/server";

/**
 * Counts transactions *entered* so far in the calendar month `today` falls
 * in — filtered on `created_at`, not the transaction's own (user-chosen)
 * `date`. A free-tier entry quota has to track real usage rate; filtering
 * on `date` instead would let someone dodge it entirely by backdating every
 * row to a past month while still inserting any number of them right now.
 */
export async function getMonthlyOperationCount(
  supabase: Awaited<ReturnType<typeof createClient>>,
  businessId: string,
  today: Date = new Date(),
): Promise<number> {
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .gte("created_at", monthStart);

  return count ?? 0;
}
