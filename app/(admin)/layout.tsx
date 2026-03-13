import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin");

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    redirect("/login?redirectTo=/admin");
  }
  const admin = createAdminClient();
  const { data: role } = await admin
    .from("admin_roles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!role) {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/admin/dashboard" className="font-semibold">
            Admin
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/admin/dashboard" className="text-muted-foreground hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/admin/products" className="text-muted-foreground hover:text-foreground">
              Products
            </Link>
            <Link href="/admin/campaigns" className="text-muted-foreground hover:text-foreground">
              Campaigns
            </Link>
            <Link href="/admin/orders" className="text-muted-foreground hover:text-foreground">
              Orders
            </Link>
            <Link href="/admin/preorders" className="text-muted-foreground hover:text-foreground">
              Preorders
            </Link>
            <Link href="/admin/payments" className="text-muted-foreground hover:text-foreground">
              Payments
            </Link>
            <Link href="/" className="text-muted-foreground hover:text-foreground">
              Storefront
            </Link>
          </nav>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8 flex-1">{children}</main>
    </div>
  );
}
