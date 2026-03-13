"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { manualProcessCharges } from "@/lib/actions/admin-preorder";

export function ProcessChargesButton({ campaignId }: { campaignId?: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleProcess() {
    setLoading(true);
    setMessage(null);
    try {
      const result = await manualProcessCharges(campaignId);
      setMessage(
        `Processed ${result.processed} preorder(s). Charged: ${result.charged}.`
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={handleProcess} disabled={loading}>
        {loading ? "Processing…" : campaignId ? "Process charges (this campaign)" : "Process charges (all pending)"}
      </Button>
      {message && (
        <span className="text-sm text-muted-foreground">{message}</span>
      )}
    </div>
  );
}
