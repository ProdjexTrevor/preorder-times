/**
 * Shared logic for closing campaigns, processing charges, and retrying failed.
 * Used by admin Server Actions (manual POC) and optionally by cron routes.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/client";

const MAX_RETRIES = 3;

export type CloseResult = { closed: number; campaignId: string };
export type ChargeResult = { charged: number; processed: number };
export type RetryResult = { scheduled: number };

export async function closeCampaign(campaignId: string): Promise<CloseResult> {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { error: campaignError } = await supabase
    .from("preorder_campaigns")
    .update({ status: "closed", updated_at: now })
    .eq("id", campaignId)
    .in("status", ["active", "scheduled"]);

  if (campaignError) throw new Error(campaignError.message);

  const { data: updated } = await supabase
    .from("preorders")
    .update({
      payment_status: "payment_pending_attempt",
      updated_at: now,
    })
    .eq("campaign_id", campaignId)
    .in("payment_status", ["awaiting_preorder_close"])
    .select("id");

  return { closed: updated?.length ?? 0, campaignId };
}

export async function processCharges(campaignId?: string): Promise<ChargeResult> {
  const supabase = createAdminClient();
  const stripe = getStripe();

  let query = supabase
    .from("preorders")
    .select(
      `
      id, user_id, total_cents, subtotal_cents, tax_cents, currency, retry_count,
      shipping_address_id, billing_address_id, shipping_method_id, shipping_amount_cents,
      payment_methods(stripe_payment_method_id, stripe_customer_id)
    `
    )
    .eq("payment_status", "payment_pending_attempt")
    .limit(50);

  if (campaignId) {
    query = query.eq("campaign_id", campaignId);
  }

  const { data: preorders } = await query;

  if (!preorders?.length) {
    return { charged: 0, processed: 0 };
  }

  let charged = 0;
  for (const po of preorders) {
    const rawPm = (po as {
      payment_methods:
        | { stripe_payment_method_id: string; stripe_customer_id: string }
        | { stripe_payment_method_id: string; stripe_customer_id: string }[]
        | null;
    }).payment_methods;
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
        const { data: order } = await supabase
          .from("orders")
          .insert({
            user_id: po.user_id,
            preorder_id: po.id,
            order_number: `ORD-${Date.now()}-${po.id.slice(0, 8)}`,
            status: "paid",
            shipping_address_id:
              (po as { shipping_address_id?: string | null }).shipping_address_id ??
              null,
            billing_address_id:
              (po as { billing_address_id?: string | null }).billing_address_id ??
              null,
            shipping_method_id:
              (po as { shipping_method_id?: string | null }).shipping_method_id ??
              null,
            subtotal_cents:
              (po as { subtotal_cents?: number }).subtotal_cents ?? po.total_cents,
            tax_cents: (po as { tax_cents?: number }).tax_cents ?? 0,
            total_cents: po.total_cents,
            shipping_amount_cents:
              (po as { shipping_amount_cents?: number }).shipping_amount_cents ?? 0,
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
        await supabase
          .from("preorders")
          .update({
            payment_status: "payment_failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", po.id);
      }
    } catch (err: unknown) {
      const stripeErr = err as { code?: string; message?: string };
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

  return { charged, processed: preorders.length };
}

export async function retryFailed(): Promise<RetryResult> {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data: preorders } = await supabase
    .from("preorders")
    .select("id")
    .eq("payment_status", "retry_scheduled")
    .lte("next_retry_at", now);

  if (!preorders?.length) {
    return { scheduled: 0 };
  }

  await supabase
    .from("preorders")
    .update({
      payment_status: "payment_pending_attempt",
      next_retry_at: null,
      updated_at: now,
    })
    .in("id", preorders.map((p) => p.id));

  return { scheduled: preorders.length };
}
