import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { CloseCampaignButton } from "@/components/admin/CloseCampaignButton";

export default async function AdminCampaignsPage() {
  const supabase = createAdminClient();
  const { data: campaigns } = await supabase
    .from("preorder_campaigns")
    .select("id, name, slug, status, starts_at, ends_at, created_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Preorder campaigns</h1>
        <Link href="/admin/campaigns/new">
          <Button>New campaign</Button>
        </Link>
      </div>
      {campaigns?.length ? (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-4 font-medium">Name</th>
                  <th className="text-left p-4 font-medium">Status</th>
                  <th className="text-left p-4 font-medium">Starts</th>
                  <th className="text-left p-4 font-medium">Ends</th>
                  <th className="text-left p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="p-4">{c.name}</td>
                    <td className="p-4">{c.status}</td>
                    <td className="p-4 text-muted-foreground">
                      {formatDate(c.starts_at)}
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {formatDate(c.ends_at)}
                    </td>
                    <td className="p-4 flex flex-wrap items-center gap-2">
                      {(c.status === "active" || c.status === "scheduled") && (
                        <CloseCampaignButton
                          campaignId={c.id}
                          campaignName={c.name}
                        />
                      )}
                      <Link href={`/admin/campaigns/${c.id}/edit`}>
                        <Button variant="outline" size="sm">
                          Edit
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No campaigns yet.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
