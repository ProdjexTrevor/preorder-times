"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { manualCloseCampaign } from "@/lib/actions/admin-preorder";

export function CloseCampaignButton({
  campaignId,
  campaignName,
  disabled,
}: {
  campaignId: string;
  campaignName: string;
  disabled?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleClose() {
    setLoading(true);
    setMessage(null);
    try {
      const result = await manualCloseCampaign(campaignId);
      setMessage(
        result.closed > 0
          ? `Closed. ${result.closed} preorder(s) ready to charge.`
          : "Campaign closed. No preorders were awaiting close."
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleClose}
        disabled={disabled || loading}
      >
        {loading ? "Closing…" : "Close campaign"}
      </Button>
      {message && (
        <span className="text-xs text-muted-foreground">{message}</span>
      )}
    </div>
  );
}
