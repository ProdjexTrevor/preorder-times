import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function PreordersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: preorders } = await supabase
    .from("preorders")
    .select(`
      id, payment_status, total_cents, created_at,
      preorder_campaigns(name, slug)
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Preorders</h1>
      {preorders?.length ? (
        <div className="space-y-4">
          {preorders.map((p) => (
            <Link key={p.id} href={`/account/preorders/${p.id}`}>
              <Card className="hover:border-primary/50 transition-colors">
                <CardContent className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">
                      {(() => {
                        const c = (p as { preorder_campaigns?: { name: string } | { name: string }[] | null }).preorder_campaigns;
                        return Array.isArray(c) ? c[0]?.name : c?.name;
                      })() ?? "Preorder"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(p.created_at)} · {formatCents(p.total_cents)}
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground capitalize">
                    {p.payment_status.replace(/_/g, " ")}
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No preorders yet.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
