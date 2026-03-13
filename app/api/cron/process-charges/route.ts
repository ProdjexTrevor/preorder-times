import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/client";

export const dynamic = "force-dynamic";
const CRON_SECRET = process.env.CRON_SECRET;
const MAX_RETRIES = 3;

/**
 * Vercel Cron: charge preorders in payment_pending_attempt.
 * Create PaymentIntent off-session and confirm; webhooks handle success/failure.
 */
export async function GET(request: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (CRON_SECRET && request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const stripe = getStripe();

  const { data: preorders } = await supabase
    .from("preorders")
    .select(`
      id, user_id, total_cents, subtotal_cents, tax_cents, currency, retry_count,
      shipping_address_id, billing_address_id, shipping_method_id, shipping_amount_cents,
      payment_methods(stripe_payment_method_id, stripe_customer_id)
    `)
    .eq("payment_status", "payment_pending_attempt")
    .limit(50);

  if (!preorders?.length) {
    return NextResponse.json({ charged: 0 });
  }

  let charged = 0;
  for (const po of preorders) {
    const rawPm = (po as { payment_methods: { stripe_payment_method_id: string; stripe_customer_id: string } | { stripe_payment_method_id: string; stripe_customer_id: string }[] | null }).payment_methods;
    const pm = Array.isArray(rawPm) ? rawPm[0] ?? null : rawPm;
    if (!pm?.stripe_payment_method_id || !pm?.stripe_customer_id) continue;

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: po.total_cents,
        currency: (po.currency as string) ?? "usd",
        customer: pm.stripe_customer_id,
        payment_method: pm.stripe_payment_method_id,
        off_session: true,
        confirm: true,
        metadata: { preorder_id: po.id },
      });

      await supabase.from("payment_attempts").insert({
        preorder_id: po.id,
        stripe_payment_intent_id: paymentIntent.id,
        status: paymentIntent.status === "succeeded" ? "succeeded" : "pending",
        amount_cents: po.total_cents,
      });

      await supabase
        .from("preorders")
        .update({
          stripe_payment_intent_id: paymentIntent.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", po.id);

      if (paymentIntent.status === "succeeded") {
        charged++;
        // Create order from preorder (simplified: single order per preorder)
        const { data: order } = await supabase
          .from("orders")
          .insert({
            user_id: po.user_id,
            preorder_id: po.id,
            order_number: `ORD-${Date.now()}-${po.id.slice(0, 8)}`,
            status: "paid",
            shipping_address_id: (po as { shipping_address_id?: string | null }).shipping_address_id ?? null,
            billing_address_id: (po as { billing_address_id?: string | null }).billing_address_id ?? null,
            shipping_method_id: (po as { shipping_method_id?: string | null }).shipping_method_id ?? null,
            subtotal_cents: (po as { subtotal_cents?: number }).subtotal_cents ?? po.total_cents,
            tax_cents: (po as { tax_cents?: number }).tax_cents ?? 0,
            total_cents: po.total_cents,
            shipping_amount_cents: (po as { shipping_amount_cents?: number }).shipping_amount_cents ?? 0,
            currency: po.currency ?? "usd",
            stripe_payment_intent_id: paymentIntent.id,
            paid_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (order) {
          const { data: items } = await supabase
            .from("preorder_items")
            .select("variant_id, quantity, price_cents")
            .eq("preorder_id", po.id);
          if (items?.length) {
            await supabase.from("order_items").insert(
              items.map((i) => ({
                order_id: order.id,
                variant_id: i.variant_id,
                quantity: i.quantity,
                price_cents: i.price_cents,
              }))
            );
          }
          await supabase
            .from("preorders")
            .update({
              payment_status: "payment_succeeded",
              order_id: order.id,
              charged_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq("id", po.id);
        }
      } else if (paymentIntent.status === "requires_action") {
        // Customer must re-authenticate; mark for retry
        await supabase
          .from("preorders")
          .update({
            payment_status: "payment_failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", po.id);
      }
    } catch (err: unknown) {
      const stripeErr = err as { code?: string; type?: string; message?: string };
      const retryCount = (po.retry_count ?? 0) + 1;
      const nextStatus =
        retryCount < MAX_RETRIES ? "retry_scheduled" : "payment_failed";
      const nextRetry =
        nextStatus === "retry_scheduled"
          ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          : null;

      await supabase.from("payment_attempts").insert({
        preorder_id: po.id,
        status: "failed",
        amount_cents: po.total_cents,
        failure_code: stripeErr?.code ?? null,
        failure_message: (stripeErr as { message?: string })?.message ?? null,
      });

      await supabase
        .from("preorders")
        .update({
          payment_status: nextStatus,
          retry_count: retryCount,
          next_retry_at: nextRetry,
          updated_at: new Date().toISOString(),
        })
        .eq("id", po.id);
    }
  }

  return NextResponse.json({ charged, processed: preorders.length });
}
