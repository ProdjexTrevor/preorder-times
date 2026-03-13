import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function OrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: orders } = await supabase
    .from("orders")
    .select("id, order_number, status, total_cents, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Orders</h1>
      {orders?.length ? (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link key={o.id} href={`/account/orders/${o.id}`}>
              <Card className="hover:border-primary/50 transition-colors">
                <CardContent className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{o.order_number}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(o.created_at)} · {formatCents(o.total_cents)}
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground capitalize">
                    {o.status}
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No orders yet. Orders appear here after your preorder is charged.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
