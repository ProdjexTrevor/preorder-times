import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents } from "@/lib/utils";

export default async function CartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // In a full implementation we'd get cart by user_id or session_id
  const { data: cart } = await supabase
    .from("carts")
    .select(
      `
      id,
      cart_items(
        id, quantity, price_cents, variant_id, campaign_id,
        product_variants(products(name, slug), name)
      )
    `
    )
    .eq(user?.id ? "user_id" : "session_id", user?.id ?? "guest")
    .limit(1)
    .single();

  type CartItem = { id: string; quantity: number; price_cents: number; product_variants?: { products?: { name: string; slug: string }; name?: string | null } };
  const items: CartItem[] = (cart as { cart_items?: CartItem[] } | null)?.cart_items ?? [];
  const subtotal = items.reduce(
    (sum, i) => sum + i.quantity * i.price_cents,
    0
  );

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Cart</h1>
      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>Your cart is empty.</p>
            <Link href="/collections" className="inline-block mt-4">
              <Button>Continue shopping</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">
                      {item.product_variants?.products?.name ?? "Product"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Qty {item.quantity} · {formatCents(item.price_cents)} each
                    </p>
                  </div>
                  <p className="font-semibold">
                    {formatCents(item.quantity * item.price_cents)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div>
            <Card>
              <CardContent className="p-6">
                <p className="flex justify-between text-lg font-semibold">
                  Subtotal <span>{formatCents(subtotal)}</span>
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Shipping and tax calculated at checkout.
                </p>
                <Link href="/checkout" className="block mt-4">
                  <Button className="w-full">Proceed to checkout</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
