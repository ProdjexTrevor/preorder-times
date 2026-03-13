import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatCents } from "@/lib/utils";

export default async function PreorderCampaignPage({
  params,
}: {
  params: Promise<{ campaignSlug: string }>;
}) {
  const { campaignSlug } = await params;
  const supabase = await createClient();
  const now = new Date();

  const { data: campaign } = await supabase
    .from("preorder_campaigns")
    .select("*")
    .eq("slug", campaignSlug)
    .eq("active", true)
    .is("deleted_at", null)
    .single();

  if (!campaign) notFound();

  const isActive =
    campaign.status === "active" ||
    (campaign.status === "scheduled" &&
      new Date(campaign.starts_at) <= now &&
      new Date(campaign.ends_at) > now);
  const isUpcoming =
    campaign.status === "scheduled" && new Date(campaign.starts_at) > now;
  const isClosed =
    campaign.status === "closed" ||
    campaign.status === "charging" ||
    campaign.status === "completed" ||
    new Date(campaign.ends_at) <= now;

  const { data: campaignProducts } = await supabase
    .from("preorder_campaign_products")
    .select(`
      id, variant_id, price_cents, max_quantity_per_order,
      product_variants(id, name, sku, product_id),
      products(id, name, slug)
    `)
    .eq("campaign_id", campaign.id)
    .order("sort_order");

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <span className="text-xs font-medium text-primary uppercase tracking-wider">
            Preorder
          </span>
          <h1 className="text-4xl font-bold mt-1">{campaign.name}</h1>
          {campaign.ship_window_text && (
            <p className="text-muted-foreground mt-2">{campaign.ship_window_text}</p>
          )}
          <p className="text-sm text-muted-foreground mt-2">
            {isUpcoming &&
              `Starts ${new Date(campaign.starts_at).toLocaleString()}`}
            {isActive &&
              `Ends ${new Date(campaign.ends_at).toLocaleString()} · You won't be charged until after the preorder closes.`}
            {isClosed && "This preorder has closed."}
          </p>
        </div>

        {campaign.terms && (
          <Card className="mb-8">
            <CardHeader>
              <h2 className="font-semibold">Preorder terms</h2>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground whitespace-pre-wrap">
              {campaign.terms}
            </CardContent>
          </Card>
        )}

        <h2 className="text-xl font-semibold mb-4">Products</h2>
        <div className="space-y-4">
          {(campaignProducts ?? []).map((cp) => {
            const raw = cp as { products?: { name: string; slug: string } | { name: string; slug: string }[]; product_variants?: { name: string | null } | { name: string | null }[] };
            const p = Array.isArray(raw.products) ? raw.products[0] : raw.products;
            const v = Array.isArray(raw.product_variants) ? raw.product_variants[0] : raw.product_variants;
            return (
              <Card key={cp.id}>
                <CardContent className="p-4 flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <Link
                      href={`/products/${p?.slug ?? ""}`}
                      className="font-medium hover:underline"
                    >
                      {p?.name}
                    </Link>
                    {v?.name && (
                      <p className="text-sm text-muted-foreground">{v.name}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold">
                      {formatCents(cp.price_cents)}
                    </span>
                    {isActive && (
                      <Link href={`/checkout?campaign=${campaign.id}`}>
                        <Button size="sm">Preorder</Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        {(!campaignProducts || campaignProducts.length === 0) && (
          <p className="text-muted-foreground">No products in this drop.</p>
        )}
      </div>
    </div>
  );
}
