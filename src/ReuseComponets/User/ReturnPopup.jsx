/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// The values are what the backend stores; the order's page shows the labels.
export const RETURN_REASONS = [
  { value: "wrong-size", label: "Wrong size" },
  { value: "defective", label: "Damaged or defective" },
  { value: "not-as-described", label: "Not as described" },
  { value: "changed-mind", label: "Changed my mind" },
];

// Asks why an item is going back. onSubmit(reason, comments) resolves to false
// when the request failed: then the form keeps what the customer typed.
export default function ReturnPopup({ open, onOpenChange, onSubmit, itemName }) {
  const [reason, setReason] = useState("");
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onSubmit(reason, comments);
      if (ok !== false) {
        setReason("");
        setComments("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Return item</DialogTitle>
          <DialogDescription>
            {itemName
              ? `Tell us why you're returning ${itemName}.`
              : "Tell us why you're returning this item."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="return-reason">Reason</Label>
            <Select value={reason} onValueChange={setReason} disabled={submitting}>
              <SelectTrigger id="return-reason" className="h-10">
                <SelectValue placeholder="Choose a reason" />
              </SelectTrigger>
              <SelectContent>
                {RETURN_REASONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="return-comments">Details (optional)</Label>
            <Textarea
              id="return-comments"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              disabled={submitting}
              className="min-h-[96px] resize-none"
              placeholder="Anything that helps us sort it out quickly"
            />
          </div>
          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" className="rounded-full sm:ml-2" disabled={!reason || submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? "Sending…" : "Request return"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
