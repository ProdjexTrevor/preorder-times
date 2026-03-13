import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function ConfirmationPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-xl text-center">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold">Preorder confirmed</h1>
          <p className="text-muted-foreground">
            No charge has been made. Your payment method has been saved securely.
            We will charge you only after the preorder window closes.
          </p>
        </CardHeader>
        <CardContent>
          <Link href="/account/preorders">
            <Button className="w-full">View my preorders</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
