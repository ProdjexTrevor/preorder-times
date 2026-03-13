import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCents } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const supabase = createAdminClient();

  const { count: productsCount } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null);

  const { count: campaignsCount } = await supabase
    .from("preorder_campaigns")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null);

  const { count: preordersCount } = await supabase
    .from("preorders")
    .select("id", { count: "exact", head: true });

  const { data: recentOrders } = await supabase
    .from("orders")
    .select("id, order_number, status, total_cents, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: failedCharges } = await supabase
    .from("preorders")
    .select("id, total_cents, updated_at")
    .eq("payment_status", "payment_failed")
    .limit(5);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Products</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{productsCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Preorder campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{campaignsCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Total preorders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{preordersCount ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Recent orders</CardTitle>
          </CardHeader>
          <CardContent>
            {recentOrders?.length ? (
              <ul className="space-y-2 text-sm">
                {recentOrders.map((o) => (
                  <li key={o.id} className="flex justify-between">
                    <span>{o.order_number}</span>
                    <span>{formatCents(o.total_cents)} · {o.status}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No orders yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Failed charges (recent)</CardTitle>
          </CardHeader>
          <CardContent>
            {failedCharges?.length ? (
              <ul className="space-y-2 text-sm">
                {failedCharges.map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <span>{p.id.slice(0, 8)}…</span>
                    <span>{formatCents(p.total_cents)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">None.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
