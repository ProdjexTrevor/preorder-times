import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AddressesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: addresses } = await supabase
    .from("addresses")
    .select("*")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Addresses</h1>
      {addresses?.length ? (
        <div className="space-y-4">
          {addresses.map((a) => (
            <Card key={a.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{a.label ?? a.full_name}</CardTitle>
                {a.is_default_shipping && (
                  <span className="text-xs text-muted-foreground">Default shipping</span>
                )}
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {a.line1}
                {a.line2 && `, ${a.line2}`}
                <br />
                {a.city}, {a.state} {a.postal_code}
                <br />
                {a.country}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No saved addresses. Add one at checkout.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
