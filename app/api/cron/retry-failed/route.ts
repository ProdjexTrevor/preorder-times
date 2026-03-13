import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
const CRON_SECRET = process.env.CRON_SECRET;

/**
 * Vercel Cron: move retry_scheduled preorders to payment_pending_attempt when next_retry_at is due.
 * process-charges job will then pick them up.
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

  const { data: preorders } = await supabase
    .from("preorders")
    .select("id")
    .eq("payment_status", "retry_scheduled")
    .lte("next_retry_at", now);

  if (!preorders?.length) {
    return NextResponse.json({ scheduled: 0 });
  }

  await supabase
    .from("preorders")
    .update({
      payment_status: "payment_pending_attempt",
      next_retry_at: null,
      updated_at: now,
    })
    .in("id", preorders.map((p) => p.id));

  return NextResponse.json({ scheduled: preorders.length });
}
