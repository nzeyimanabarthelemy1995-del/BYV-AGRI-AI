import React, { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { logAudit } from "@/lib/audit";
import { cancelSubscription } from "@/lib/subscription";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export default function CancelSubscriptionDialog({ open, onOpenChange, subscription, onCancelled }) {
  const { user } = useAuth();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const updated = await cancelSubscription(subscription, reason);
      await logAudit({ user, action: "subscription.cancel", resource: "Subscription", resource_id: subscription.id, meta: { reason } });
      onOpenChange(false);
      onCancelled?.(updated);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card">
        <DialogHeader><DialogTitle>Cancel subscription</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your plan remains active until the current period ends, then will not renew. No payment is refunded by this action.</p>
        <div className="space-y-1.5">
          <Label>Reason (optional)</Label>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Tell us why you're cancelling…" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Keep plan</Button>
          <Button variant="destructive" disabled={busy} onClick={submit}>
            {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Cancel subscription
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}