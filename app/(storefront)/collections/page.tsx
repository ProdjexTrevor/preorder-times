import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";

export default async function CollectionsPage() {
  const supabase = await createClient();
  const { data: collections } = await supabase
    .from("collections")
    .select("id, name, slug, description, image_url")
    .is("deleted_at", null)
    .order("sort_order");

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Collections</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(collections ?? []).map((c) => (
          <Link key={c.id} href={`/collections/${c.slug}`}>
            <Card className="overflow-hidden h-full hover:border-primary/50 transition-colors">
              {c.image_url && (
                <div className="aspect-[4/3] bg-muted relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.image_url}
                    alt={c.name}
                    className="object-cover w-full h-full"
                  />
                </div>
              )}
              <CardContent className="p-4">
                <h2 className="font-semibold text-lg">{c.name}</h2>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {c.description ?? ""}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      {(!collections || collections.length === 0) && (
        <p className="text-muted-foreground">No collections yet.</p>
      )}
    </div>
  );
}
