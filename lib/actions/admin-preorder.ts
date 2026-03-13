"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  closeCampaign,
  processCharges,
  retryFailed,
} from "@/lib/services/preorder-actions";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: role } = await supabase
    .from("admin_roles")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!role) throw new Error("Forbidden: admin only");
}

export async function manualCloseCampaign(campaignId: string) {
  await requireAdmin();
  const result = await closeCampaign(campaignId);
  revalidatePath("/admin/campaigns");
  revalidatePath("/admin/preorders");
  revalidatePath("/admin/dashboard");
  return result;
}

export async function manualProcessCharges(campaignId?: string) {
  await requireAdmin();
  const result = await processCharges(campaignId);
  revalidatePath("/admin/payments");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/preorders");
  revalidatePath("/admin/dashboard");
  return result;
}

export async function manualRetryFailed() {
  await requireAdmin();
  const result = await retryFailed();
  revalidatePath("/admin/payments");
  revalidatePath("/admin/preorders");
  return result;
}
