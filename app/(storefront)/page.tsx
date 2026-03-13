import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function HomePage() {
  const supabase = await createClient();

  const { data: campaigns } = await supabase
    .from("preorder_campaigns")
    .select("id, name, slug, status, starts_at, ends_at, estimated_ship_start, estimated_ship_end")
    .eq("active", true)
    .in("status", ["scheduled", "active"])
    .order("starts_at", { ascending: true })
    .limit(6);

  const { data: products } = await supabase
    .from("products")
    .select("id, name, slug, description")
    .eq("status", "active")
    .eq("deleted_at", null)
    .limit(8);

  return (
    <div className="container mx-auto px-4 py-12">
      <section className="text-center mb-16">
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          Preorder drops. Pay when they close.
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          Join limited-time preorder campaigns. We save your payment method at checkout and charge only after the window closes.
        </p>
        <Link href="/collections">
          <Button size="lg">Shop collections</Button>
        </Link>
      </section>

      {campaigns && campaigns.length > 0 && (
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-6">Active preorders</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {campaigns.map((c) => (
              <Link key={c.id} href={`/preorder/${c.slug}`}>
                <Card className="h-full hover:border-primary/50 transition-colors">
                  <CardHeader>
                    <span className="text-xs font-medium text-primary uppercase tracking-wider">
                      Preorder
                    </span>
                    <h3 className="text-lg font-semibold">{c.name}</h3>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Ends {new Date(c.ends_at).toLocaleDateString()} · Ships{" "}
                      {c.estimated_ship_start && c.estimated_ship_end
                        ? `${new Date(c.estimated_ship_start).toLocaleDateString()} – ${new Date(c.estimated_ship_end).toLocaleDateString()}`
                        : "TBD"}
                    </p>
                    <Button className="mt-4 w-full" variant="secondary">
                      View drop
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-semibold mb-6">Products</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(products ?? []).map((p) => (
            <Link key={p.id} href={`/products/${p.slug}`}>
              <Card className="h-full hover:border-primary/50 transition-colors">
                <CardContent className="pt-6">
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {p.description ?? ""}
                  </p>
                  <Button className="mt-4 w-full" variant="outline" size="sm">
                    View product
                  </Button>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
        {(!products || products.length === 0) && (
          <p className="text-muted-foreground">No products yet. Check back soon.</p>
        )}
      </section>
    </div>
  );
}
