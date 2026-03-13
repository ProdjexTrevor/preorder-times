import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";

export default async function AdminPreordersPage() {
  const supabase = createAdminClient();
  const { data: preorders } = await supabase
    .from("preorders")
    .select("id, payment_status, total_cents, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Preorders</h1>
      {preorders?.length ? (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-4 font-medium">ID</th>
                  <th className="text-left p-4 font-medium">Date</th>
                  <th className="text-left p-4 font-medium">Total</th>
                  <th className="text-left p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {preorders.map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="p-4 font-mono text-xs">{p.id.slice(0, 8)}…</td>
                    <td className="p-4 text-muted-foreground">
                      {formatDate(p.created_at)}
                    </td>
                    <td className="p-4">{formatCents(p.total_cents)}</td>
                    <td className="p-4">{p.payment_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No preorders yet.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
