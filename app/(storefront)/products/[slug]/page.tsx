import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents } from "@/lib/utils";
import type { CampaignStatus } from "@/lib/database.types";

type PreorderState = "coming_soon" | "active" | "closed" | "sold_out";

function getPreorderState(
  campaign: { status: CampaignStatus; starts_at: string; ends_at: string } | null,
  now: Date
): PreorderState | null {
  if (!campaign) return null;
  if (campaign.status === "draft" || campaign.status === "cancelled") return null;
  if (campaign.status === "scheduled" && new Date(campaign.starts_at) > now)
    return "coming_soon";
  if (
    (campaign.status === "scheduled" || campaign.status === "active") &&
    new Date(campaign.ends_at) > now
  )
    return "active";
  if (campaign.status === "closed" || campaign.status === "charging" || campaign.status === "completed")
    return "closed";
  return "closed";
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const now = new Date();

  const { data: product } = await supabase
    .from("products")
    .select(`
      id, name, slug, description, status,
      product_variants(id, sku, name, price_cents, compare_at_cents, stock_quantity),
      product_images(id, url, alt, sort_order)
    `)
    .eq("slug", slug)
    .is("deleted_at", null)
    .single();

  if (!product || product.status !== "active") notFound();

  const variants = (product as { product_variants: { id: string; sku: string | null; name: string | null; price_cents: number; compare_at_cents: number | null; stock_quantity: number }[] })
    .product_variants ?? [];
  const images = (product as { product_images: { id: string; url: string; alt: string | null; sort_order: number }[] })
    .product_images ?? [];
  const defaultVariant = variants[0];

  // Check if this product is in an active preorder campaign
  const variantId = defaultVariant?.id ?? "";
  let campaign: {
    id: string;
    name: string;
    slug: string;
    status: CampaignStatus;
    starts_at: string;
    ends_at: string;
    estimated_ship_start: string | null;
    estimated_ship_end: string | null;
    ship_window_text: string | null;
  } | undefined;
  let campaignProduct: { price_cents: number } | null = null;

  if (variantId) {
    const { data: cp } = await supabase
      .from("preorder_campaign_products")
      .select("id, campaign_id, price_cents")
      .eq("variant_id", variantId)
      .limit(1)
      .single();
    campaignProduct = cp ?? null;
    if (cp?.campaign_id) {
      const { data: c } = await supabase
        .from("preorder_campaigns")
        .select("id, name, slug, status, starts_at, ends_at, estimated_ship_start, estimated_ship_end, ship_window_text")
        .eq("id", cp.campaign_id)
        .eq("active", true)
        .is("deleted_at", null)
        .single();
      campaign = c ?? undefined;
    }
  }

  const preorderState = getPreorderState(campaign ?? null, now);
  const displayPrice = campaignProduct?.price_cents ?? defaultVariant?.price_cents ?? 0;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-square bg-muted rounded-lg overflow-hidden relative">
          {images[0] ? (
            <img
              src={images[0].url}
              alt={images[0].alt ?? product.name}
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
          {preorderState && (
            <span className="absolute top-4 left-4 rounded bg-primary text-primary-foreground text-xs font-medium px-2 py-1">
              {preorderState === "coming_soon" && "Coming soon"}
              {preorderState === "active" && "Preorder"}
              {preorderState === "closed" && "Preorder closed"}
            </span>
          )}
        </div>

        <div>
          <h1 className="text-3xl font-bold">{product.name}</h1>
          {product.description && (
            <p className="text-muted-foreground mt-2 whitespace-pre-wrap">
              {product.description}
            </p>
          )}

          {defaultVariant && (
            <div className="mt-6">
              <p className="text-2xl font-semibold">
                {formatCents(displayPrice)}
                {defaultVariant.compare_at_cents && (
                  <span className="ml-2 text-muted-foreground line-through text-lg">
                    {formatCents(defaultVariant.compare_at_cents)}
                  </span>
                )}
              </p>

              {campaign && preorderState === "active" && (
                <Card className="mt-4 p-4 bg-muted/50">
                  <p className="font-medium">{campaign.name}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Preorder ends {new Date(campaign.ends_at).toLocaleString()}.
                    {campaign.ship_window_text
                      ? ` ${campaign.ship_window_text}`
                      : campaign.estimated_ship_start && campaign.estimated_ship_end
                        ? ` Est. ship: ${new Date(campaign.estimated_ship_start).toLocaleDateString()} – ${new Date(campaign.estimated_ship_end).toLocaleDateString()}`
                        : ""}
                  </p>
                  <Link href={`/preorder/${campaign.slug}`} className="inline-block mt-3">
                    <Button>Join preorder</Button>
                  </Link>
                </Card>
              )}

              {(!campaign || preorderState !== "active") && (
                <div className="mt-6 flex gap-3">
                  <Button disabled={defaultVariant.stock_quantity <= 0}>
                    {defaultVariant.stock_quantity <= 0
                      ? "Sold out"
                      : "Add to cart"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
