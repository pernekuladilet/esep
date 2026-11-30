import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/current";
import { setUserPlan, updatePlanRequestStatus } from "@/lib/admin/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const selectClassName =
  "h-8 min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

type Props = {
  searchParams: Promise<{ saved?: string; error?: string }>;
};

export default async function AdminPage({ searchParams }: Props) {
  const { saved, error } = await searchParams;
  await requireAdmin();
  const t = await getTranslations("admin");

  const admin = createAdminClient();

  const [{ data: profiles }, { data: businesses }, { data: authUsers }, { data: planRequests }] = await Promise.all([
    admin.from("profiles").select("id, plan, created_at").order("created_at", { ascending: false }),
    admin.from("businesses").select("id, owner_id, name"),
    admin.auth.admin.listUsers(),
    admin.from("plan_requests").select("id, user_id, business_id, name, contact, requested_plan, status, created_at").order("created_at", { ascending: false }),
  ]);

  const emailById = new Map((authUsers?.users ?? []).map((u) => [u.id, u.email ?? "—"]));
  const businessNameByOwner = new Map((businesses ?? []).map((b) => [b.owner_id, b.name]));
  const businessNameById = new Map((businesses ?? []).map((b) => [b.id, b.name]));

  const users = (profiles ?? []).map((p) => ({
    id: p.id,
    email: emailById.get(p.id) ?? "—",
    plan: p.plan as (typeof PLANS)[number],
    businessName: businessNameByOwner.get(p.id) ?? "—",
    createdAt: p.created_at as string,
  }));

  return (
    <main className="mx-auto flex max-w-4xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>

      {saved && <p className="rounded-lg bg-brand/10 px-3 py-2 text-sm text-brand">{t("saved")}</p>}
      {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{t("error")}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("users.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("users.email")}</TableHead>
                <TableHead>{t("users.business")}</TableHead>
                <TableHead>{t("users.plan")}</TableHead>
                <TableHead>{t("users.changePlan")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.businessName}</TableCell>
                  <TableCell>
                    <Badge variant={user.plan === "free" ? "outline" : "default"}>{user.plan}</Badge>
                  </TableCell>
                  <TableCell>
                    <form action={setUserPlan} className="flex items-center gap-2">
                      <input type="hidden" name="userId" value={user.id} />
                      <select name="plan" defaultValue={user.plan} className={selectClassName}>
                        {PLANS.map((plan) => (
                          <option key={plan} value={plan}>
                            {plan}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm" variant="outline">
                        {t("users.save")}
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("requests.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {planRequests && planRequests.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("requests.name")}</TableHead>
                  <TableHead>{t("requests.contact")}</TableHead>
                  <TableHead>{t("requests.business")}</TableHead>
                  <TableHead>{t("requests.requestedPlan")}</TableHead>
                  <TableHead>{t("requests.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {planRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>{request.name}</TableCell>
                    <TableCell>{request.contact}</TableCell>
                    <TableCell>{request.business_id ? (businessNameById.get(request.business_id) ?? "—") : "—"}</TableCell>
                    <TableCell>
                      <Badge>{request.requested_plan}</Badge>
                    </TableCell>
                    <TableCell>
                      <form action={updatePlanRequestStatus} className="flex items-center gap-2">
                        <input type="hidden" name="requestId" value={request.id} />
                        <select name="status" defaultValue={request.status} className={selectClassName}>
                          <option value="new">{t("requests.statusOptions.new")}</option>
                          <option value="contacted">{t("requests.statusOptions.contacted")}</option>
                          <option value="done">{t("requests.statusOptions.done")}</option>
                          <option value="dismissed">{t("requests.statusOptions.dismissed")}</option>
                        </select>
                        <Button type="submit" size="sm" variant="outline">
                          {t("requests.save")}
                        </Button>
                      </form>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">{t("requests.none")}</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
