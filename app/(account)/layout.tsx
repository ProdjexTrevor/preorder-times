import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/account");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-semibold">
            Preorder Store
          </Link>
          <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground">
            Account
          </Link>
        </div>
      </header>
      <div className="container mx-auto px-4 py-8 flex gap-8">
        <aside className="w-48 shrink-0 space-y-1">
          <Link
            href="/account"
            className="block py-2 text-sm font-medium hover:underline"
          >
            Dashboard
          </Link>
          <Link
            href="/account/addresses"
            className="block py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Addresses
          </Link>
          <Link
            href="/account/preorders"
            className="block py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Preorders
          </Link>
          <Link
            href="/account/orders"
            className="block py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Orders
          </Link>
        </aside>
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
