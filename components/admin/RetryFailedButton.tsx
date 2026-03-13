"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { manualRetryFailed } from "@/lib/actions/admin-preorder";

export function RetryFailedButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleRetry() {
    setLoading(true);
    setMessage(null);
    try {
      const result = await manualRetryFailed();
      setMessage(
        result.scheduled > 0
          ? `${result.scheduled} preorder(s) moved to pending. Run "Process charges" to retry.`
          : "No retry_scheduled preorders due."
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={handleRetry} disabled={loading}>
        {loading ? "Scheduling…" : "Retry failed (schedule for charge)"}
      </Button>
      {message && (
        <span className="text-sm text-muted-foreground">{message}</span>
      )}
    </div>
  );
}
