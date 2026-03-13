import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
const CRON_SECRET = process.env.CRON_SECRET;

/**
 * Vercel Cron: close preorder campaigns that have passed ends_at.
 * Mark preorders as awaiting_preorder_close -> payment_pending_attempt for charge job.
 */
export async function GET(request: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (CRON_SECRET && request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data: campaigns } = await supabase
    .from("preorder_campaigns")
    .select("id")
    .eq("status", "active")
    .lt("ends_at", now);

  if (!campaigns?.length) {
    return NextResponse.json({ closed: 0 });
  }

  for (const c of campaigns) {
    await supabase
      .from("preorder_campaigns")
      .update({
        status: "closed",
        updated_at: now,
      })
      .eq("id", c.id);

    await supabase
      .from("preorders")
      .update({
        payment_status: "payment_pending_attempt",
        updated_at: now,
      })
      .eq("campaign_id", c.id)
      .in("payment_status", ["awaiting_preorder_close"]);
  }

  return NextResponse.json({ closed: campaigns.length });
}
