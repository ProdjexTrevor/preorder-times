import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";

export default async function PreorderDetailPage({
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

  const { data: preorder } = await supabase
    .from("preorders")
    .select(`
      id, payment_status, subtotal_cents, shipping_amount_cents, tax_cents, total_cents,
      created_at, charged_at,
      preorder_campaigns(name, slug, ends_at),
      preorder_items(quantity, price_cents, product_variants(products(name)))
    `)
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!preorder) notFound();

  const preorderData = preorder as {
    preorder_campaigns?: { name: string; slug: string; ends_at: string } | { name: string; slug: string; ends_at: string }[] | null;
    preorder_items?: { quantity: number; price_cents: number; product_variants?: { products?: { name: string } | null } | null }[];
  };
  const campaign = Array.isArray(preorderData.preorder_campaigns)
    ? preorderData.preorder_campaigns[0] ?? null
    : preorderData.preorder_campaigns ?? null;
  const items = preorderData.preorder_items ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        Preorder: {campaign?.name ?? "—"}
      </h1>
      <Card>
        <CardHeader>
          <p className="text-sm text-muted-foreground">
            Placed {formatDate(preorder.created_at)}
            {campaign?.ends_at && (
              <> · Window closed {formatDate(campaign.ends_at)}</>
            )}
          </p>
          <p className="font-medium capitalize">
            Status: {preorder.payment_status.replace(/_/g, " ")}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul>
            {items.map((item, i) => (
              <li key={i} className="flex justify-between text-sm">
                <span>
                  {item.product_variants?.products?.name ?? "Item"} × {item.quantity}
                </span>
                <span>{formatCents(item.quantity * item.price_cents)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t pt-4 space-y-1 text-sm">
            <p className="flex justify-between">
              Subtotal <span>{formatCents(preorder.subtotal_cents)}</span>
            </p>
            <p className="flex justify-between">
              Shipping <span>{formatCents(preorder.shipping_amount_cents)}</span>
            </p>
            <p className="flex justify-between">
              Tax <span>{formatCents(preorder.tax_cents)}</span>
            </p>
            <p className="flex justify-between font-semibold">
              Total <span>{formatCents(preorder.total_cents)}</span>
            </p>
          </div>
          {preorder.charged_at && (
            <p className="text-sm text-muted-foreground">
              Charged on {formatDate(preorder.charged_at)}.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
