import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy, Gift } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import AccountSection from "@/ReuseComponets/User/AccountSection";
import EmptyState from "@/ReuseComponets/User/EmptyState";

// The amount the backend credits to both wallets (offerController).
const REFERRAL_BONUS = "₹200";
const COPIED_FOR = 2500;

export default function ReferralCode() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef(null);

  const loadCode = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await axiosInstance.get("/users/refferalCode");
      setCode(data.referralCode ?? "");
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching referral code:", error);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadCode();
  }, [loadCode]);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), COPIED_FOR);
    } catch {
      notify.error("Couldn't copy the code. Please copy it by hand.");
    }
  };

  let content;
  if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your referral code"
        actions={
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={loadCode}>
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else {
    content = (
      <div className="max-w-lg">
        <div className="flex items-start gap-3 rounded-xl bg-neutral-50 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
            <Gift className="h-4 w-4 text-foreground/70" aria-hidden="true" />
          </span>
          <p className="text-sm text-foreground">
            When a friend signs up and enters your code, you both get{" "}
            <span className="font-semibold">{REFERRAL_BONUS}</span> in your wallets.
          </p>
        </div>

        <p className="mt-6 text-sm font-medium text-foreground">Your code</p>
        {status === "loading" ? (
          <div className="mt-2 h-14 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
        ) : (
          <div className="mt-2 flex h-14 items-center justify-between gap-3 rounded-xl border border-dashed px-4">
            <code className="truncate font-mono text-xl font-semibold tracking-widest text-foreground">
              {code || "—"}
            </code>
            <Button
              variant="outline"
              className="h-9 shrink-0 rounded-full px-4"
              onClick={copyCode}
              disabled={!code}
            >
              {copied ? (
                <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <AccountSection title="Refer a friend" description="Share your code and earn wallet money.">
      {content}
    </AccountSection>
  );
}
