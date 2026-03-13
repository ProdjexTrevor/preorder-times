import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCents } from "@/lib/utils";

export default async function CheckoutPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/checkout");
  }

  // Placeholder: in Phase 4 we'll add shipping form, Stripe Elements for SetupIntent, and preorder creation
  const { data: cart } = await supabase
    .from("carts")
    .select(
      `
      id,
      cart_items(id, quantity, price_cents, variant_id, campaign_id)
    `
    )
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const items = (cart as { cart_items?: { quantity: number; price_cents: number }[] })
    ?.cart_items ?? [];
  const subtotal = items.reduce(
    (sum, i) => sum + i.quantity * i.price_cents,
    0
  );

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <h1 className="text-3xl font-bold mb-8">Checkout (Preorder)</h1>
      <Card>
        <CardHeader>
          <CardTitle>Review your preorder</CardTitle>
          <p className="text-sm text-muted-foreground">
            You will not be charged now. We will save your payment method and
            charge you only after the preorder window closes.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="font-medium">
            Subtotal: {formatCents(subtotal)}
          </p>
          <p className="text-sm text-muted-foreground">
            Shipping and tax will be calculated in the next step. In Phase 4 we
            will add: shipping/billing forms, Stripe SetupIntent (save card), and
            preorder creation.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
