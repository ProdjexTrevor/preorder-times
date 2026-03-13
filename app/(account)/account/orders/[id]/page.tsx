import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: order } = await supabase
    .from("orders")
    .select(`
      id, order_number, status, subtotal_cents, shipping_amount_cents, tax_cents, total_cents,
      paid_at, created_at,
      order_items(quantity, price_cents, product_variants(products(name))),
      shipments(carrier, tracking_number, tracking_url, status, shipped_at)
    `)
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!order) notFound();

  const orderData = order as {
    order_items?: { quantity: number; price_cents: number; product_variants?: { products?: { name: string } | null } | null }[];
    shipments?: { carrier: string | null; tracking_number: string | null; tracking_url: string | null; status: string; shipped_at: string | null }[];
  };
  const items = orderData.order_items ?? [];
  const shipments = orderData.shipments ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Order {(order as { order_number: string }).order_number}</h1>
      <Card>
        <CardHeader>
          <p className="text-sm text-muted-foreground">
            Placed {formatDate(order.created_at)}
            {order.paid_at && ` · Paid ${formatDate(order.paid_at)}`}
          </p>
          <p className="font-medium capitalize">Status: {order.status}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul>
            {items.map((item, i) => (
              <li key={i} className="flex justify-between text-sm">
                <span>
                  {(item.product_variants as { products?: { name: string } | null } | undefined)?.products?.name ?? "Item"} × {item.quantity}
                </span>
                <span>{formatCents(item.quantity * item.price_cents)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t pt-4 space-y-1 text-sm">
            <p className="flex justify-between">
              Subtotal <span>{formatCents(order.subtotal_cents)}</span>
            </p>
            <p className="flex justify-between">
              Shipping <span>{formatCents(order.shipping_amount_cents)}</span>
            </p>
            <p className="flex justify-between">
              Tax <span>{formatCents(order.tax_cents)}</span>
            </p>
            <p className="flex justify-between font-semibold">
              Total <span>{formatCents(order.total_cents)}</span>
            </p>
          </div>
        </CardContent>
      </Card>

      {shipments.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Shipment</h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {shipments.map((s, i) => (
              <p key={i} className="text-sm">
                {s.carrier && <span className="font-medium">{s.carrier} </span>}
                {s.tracking_url ? (
                  <a
                    href={s.tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {s.tracking_number ?? "Track"}
                  </a>
                ) : (
                  s.tracking_number
                )}
                {s.shipped_at && (
                  <span className="text-muted-foreground ml-2">
                    Shipped {formatDate(s.shipped_at)}
                  </span>
                )}
              </p>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
