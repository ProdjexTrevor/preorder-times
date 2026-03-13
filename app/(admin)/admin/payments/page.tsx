import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent } from "@/components/ui/card";
import { formatCents, formatDate } from "@/lib/utils";
import { ProcessChargesButton } from "@/components/admin/ProcessChargesButton";
import { RetryFailedButton } from "@/components/admin/RetryFailedButton";

export default async function AdminPaymentsPage() {
  const supabase = createAdminClient();

  const { count: pendingCount } = await supabase
    .from("preorders")
    .select("id", { count: "exact", head: true })
    .eq("payment_status", "payment_pending_attempt");

  const { data: attempts } = await supabase
    .from("payment_attempts")
    .select("id, preorder_id, status, amount_cents, failure_code, failure_message, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: failedPreorders } = await supabase
    .from("preorders")
    .select("id, total_cents, retry_count, next_retry_at")
    .eq("payment_status", "payment_failed");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Payments</h1>
        <div className="flex flex-wrap items-center gap-4">
          <ProcessChargesButton />
          <RetryFailedButton />
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">
            <strong>Manual POC:</strong> Close campaigns from the Campaigns page, then run
            &quot;Process charges&quot; here to charge all pending preorders. Use
            &quot;Retry failed&quot; to move retry_scheduled preorders back to pending, then
            run &quot;Process charges&quot; again.
          </p>
          {(pendingCount ?? 0) > 0 && (
            <p className="text-sm mt-2 font-medium">
              {pendingCount} preorder(s) pending charge.
            </p>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="font-semibold mb-4">Failed charges ({failedPreorders?.length ?? 0})</h2>
        {failedPreorders?.length ? (
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left p-4 font-medium">Preorder ID</th>
                    <th className="text-left p-4 font-medium">Amount</th>
                    <th className="text-left p-4 font-medium">Retries</th>
                    <th className="text-left p-4 font-medium">Next retry</th>
                  </tr>
                </thead>
                <tbody>
                  {failedPreorders.map((p) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="p-4 font-mono text-xs">{p.id.slice(0, 8)}…</td>
                      <td className="p-4">{formatCents(p.total_cents)}</td>
                      <td className="p-4">{p.retry_count}</td>
                      <td className="p-4 text-muted-foreground">
                        {p.next_retry_at ? formatDate(p.next_retry_at) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ) : (
          <p className="text-muted-foreground">No failed charges.</p>
        )}
      </div>

      <div>
        <h2 className="font-semibold mb-4">Payment attempts (recent)</h2>
        {attempts?.length ? (
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left p-4 font-medium">Date</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Amount</th>
                    <th className="text-left p-4 font-medium">Failure</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="p-4 text-muted-foreground">
                        {formatDate(a.created_at)}
                      </td>
                      <td className="p-4">{a.status}</td>
                      <td className="p-4">{formatCents(a.amount_cents)}</td>
                      <td className="p-4 text-muted-foreground">
                        {a.failure_code ?? a.failure_message ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ) : (
          <p className="text-muted-foreground">No attempts yet.</p>
        )}
      </div>
    </div>
  );
}
