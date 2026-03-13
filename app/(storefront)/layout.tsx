import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-semibold text-lg">
            Preorder Store
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/collections" className="text-sm text-muted-foreground hover:text-foreground">
              Collections
            </Link>
            <Link href="/cart" className="text-sm text-muted-foreground hover:text-foreground">
              Cart
            </Link>
            {user ? (
              <>
                <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground">
                  Account
                </Link>
                <form action="/api/auth/signout" method="post">
                  <Button type="submit" variant="ghost" size="sm">
                    Sign out
                  </Button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Sign up</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-8 mt-auto">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Preorder Store — No charge until the drop closes.
        </div>
      </footer>
    </div>
  );
}
