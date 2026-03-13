import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCents } from "@/lib/utils";

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: collection } = await supabase
    .from("collections")
    .select("id, name, slug, description, image_url")
    .eq("slug", slug)
    .is("deleted_at", null)
    .single();

  if (!collection) notFound();

  const { data: products } = await supabase
    .from("products")
    .select(`
      id, name, slug, description,
      product_variants(id, price_cents, compare_at_cents, stock_quantity)
    `)
    .eq("collection_id", collection.id)
    .eq("status", "active")
    .is("deleted_at", null);

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-8">
        {collection.image_url && (
          <div className="aspect-[3/1] max-h-64 rounded-lg overflow-hidden bg-muted mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={collection.image_url}
              alt={collection.name}
              className="object-cover w-full h-full"
            />
          </div>
        )}
        <h1 className="text-3xl font-bold">{collection.name}</h1>
        {collection.description && (
          <p className="text-muted-foreground mt-2">{collection.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {(products ?? []).map((p) => {
          const variants = (p as { product_variants?: { price_cents: number; compare_at_cents: number | null }[] })
            .product_variants ?? [];
          const minPrice = variants.length
            ? Math.min(...variants.map((v) => v.price_cents))
            : 0;
          return (
            <Link key={p.id} href={`/products/${p.slug}`}>
              <Card className="h-full hover:border-primary/50 transition-colors">
                <CardContent className="pt-6">
                  <h2 className="font-semibold">{p.name}</h2>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {p.description ?? ""}
                  </p>
                  <p className="mt-2 font-medium">{formatCents(minPrice)}</p>
                  <Button className="mt-4 w-full" variant="outline" size="sm">
                    View product
                  </Button>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
      {(!products || products.length === 0) && (
        <p className="text-muted-foreground">No products in this collection.</p>
      )}
    </div>
  );
}
