/* eslint-disable react/prop-types */
import { useState } from "react";
import { notify } from "@/lib/notify";
import { CheckCircle, Gift, Loader2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosInstance from "@/config/axiosConfig";

export default function RefferalPopUp({ seen, isOpen, onClose }) {
  const [referralCode, setReferralCode] = useState("");
  const [pending, setPending] = useState(null); // "apply" | "skip" | null
  const [error, setError] = useState("");

  const handleApplyCode = async () => {
    setPending("apply");
    setError("");
    try {
      await axiosInstance.post("/users/refferal", { code: referralCode.trim(), seen });
      notify.success("Referral code applied.");
      onClose();
    } catch (err) {
      console.error("Error applying referral code:", err);
      setError(
        err.response?.status === 404
          ? "That referral code isn't valid."
          : err.response?.data?.message ?? "Couldn't apply the code. Please try again."
      );
    } finally {
      setPending(null);
    }
  };

  // Skipping always closes: if the server call fails the prompt comes back on
  // a later visit, which is harmless.
  const handleSkip = async () => {
    setPending("skip");
    try {
      await axiosInstance.post("/users/skip");
    } catch (err) {
      console.error("Error skipping referral offer:", err);
    } finally {
      setPending(null);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Gift className="w-6 h-6 text-purple-500" aria-hidden="true" />
            Enter Referral Code
          </DialogTitle>
          <DialogDescription>
            Were you invited by a friend? Enter their code, or skip.
          </DialogDescription>
        </DialogHeader>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (referralCode.trim() && !pending) handleApplyCode();
          }}
        >
          <div>
            <div className="relative">
              <label htmlFor="referral-code" className="sr-only">
                Referral code
              </label>
              <Input
                id="referral-code"
                placeholder="Enter your referral code"
                value={referralCode}
                onChange={(e) => {
                  setReferralCode(e.target.value);
                  setError("");
                }}
                autoComplete="off"
                aria-invalid={Boolean(error)}
                aria-describedby="referral-code-error"
                className="pr-10"
              />
              {referralCode && (
                <button
                  type="button"
                  onClick={() => {
                    setReferralCode("");
                    setError("");
                  }}
                  aria-label="Clear code"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            {/* Space kept for the message, so the buttons don't jump. */}
            <p
              id="referral-code-error"
              role="alert"
              className="mt-1.5 min-h-5 text-sm text-destructive"
            >
              {error}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              type="submit"
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
              disabled={!referralCode.trim() || Boolean(pending)}
            >
              {pending === "apply" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" aria-hidden="true" />
              )}
              Apply Code
            </Button>
            <Button
              type="button"
              onClick={handleSkip}
              variant="outline"
              className="flex-1"
              disabled={Boolean(pending)}
            >
              {pending === "skip" && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
              )}
              Skip
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
