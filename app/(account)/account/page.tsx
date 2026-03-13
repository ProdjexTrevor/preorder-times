import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function AccountDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single();

  const { data: recentPreorders } = await supabase
    .from("preorders")
    .select("id, payment_status, total_cents, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: recentOrders } = await supabase
    .from("orders")
    .select("id, order_number, status, total_cents, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Account</h1>
        <p className="text-muted-foreground">
          {profile?.full_name ?? "User"} · {profile?.email ?? user.email}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent preorders</CardTitle>
        </CardHeader>
        <CardContent>
          {recentPreorders?.length ? (
            <ul className="space-y-2">
              {recentPreorders.map((p) => (
                <li key={p.id} className="flex justify-between text-sm">
                  <Link href={`/account/preorders/${p.id}`} className="hover:underline">
                    {formatDate(p.created_at)} · {formatCents(p.total_cents)}
                  </Link>
                  <span className="text-muted-foreground">{p.payment_status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No preorders yet.</p>
          )}
          <Link href="/account/preorders" className="inline-block mt-2">
            <Button variant="outline" size="sm">
              View all preorders
            </Button>
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent>
          {recentOrders?.length ? (
            <ul className="space-y-2">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex justify-between text-sm">
                  <Link href={`/account/orders/${o.id}`} className="hover:underline">
                    {o.order_number} · {formatCents(o.total_cents)}
                  </Link>
                  <span className="text-muted-foreground">{o.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No orders yet.</p>
          )}
          <Link href="/account/orders" className="inline-block mt-2">
            <Button variant="outline" size="sm">
              View all orders
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
