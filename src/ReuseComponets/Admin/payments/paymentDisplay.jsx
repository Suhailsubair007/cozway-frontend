/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { formatLabel } from "@/utils/format";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";

// Shared by the Payments list, a payment's page and the order page, so a
// Razorpay payment reads the same everywhere. A payment is our record of one
// Razorpay order (backend model/Payment.js); only the server marks it paid,
// once Razorpay confirms the money was captured.

export const PAYMENT_STATES = {
  created: {
    label: "Waiting for payment",
    tone: "warning",
    help: "Checkout was opened; the customer hasn't paid yet.",
  },
  failed: {
    label: "Attempt failed",
    tone: "danger",
    help: "The customer's last try failed. They can still pay until it expires.",
  },
  paid: {
    label: "Paid",
    tone: "success",
    help: "Razorpay confirmed the money. The order is paid, or the wallet credited.",
  },
  expired: {
    label: "Expired",
    tone: "neutral",
    help: "Not paid in time. An order's items were cancelled and their stock released.",
  },
};

export function PaymentStatusBadge({ status, className }) {
  const state = PAYMENT_STATES[status];
  return (
    <StatusBadge
      status={status}
      label={state?.label}
      tone={state?.tone ?? "neutral"}
      className={className}
    />
  );
}

// Razorpay's status for one attempt.
const ATTEMPT_TONES = {
  created: "warning",
  authorized: "info",
  captured: "success",
  refunded: "neutral",
  failed: "danger",
};

export function AttemptStatusBadge({ status }) {
  return <StatusBadge status={status} tone={ATTEMPT_TONES[status] ?? "neutral"} />;
}

export const purposeLabel = (purpose) =>
  purpose === "wallet_topup" ? "Wallet top-up" : "Order payment";

const METHODS = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet app",
  emi: "EMI",
  cardless_emi: "Cardless EMI",
  paylater: "Pay later",
};

export const methodLabel = (method) =>
  !method || method === "unknown" ? "—" : METHODS[method] ?? formatLabel(method);

// The same page in the Razorpay Dashboard (in the mode the keys are for).
export const razorpayDashboardUrl = (id) =>
  id?.startsWith("pay_")
    ? `https://dashboard.razorpay.com/app/payments/${id}`
    : `https://dashboard.razorpay.com/app/orders/${id}`;

const relativeFormat = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
const UNITS = [
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

// "5 minutes ago", "in 20 minutes", "just now".
export function timeAgo(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormat.format(Math.round(seconds / size), unit);
    }
  }
  return "just now";
}

// A Razorpay id (or URL) in monospace with a copy button.
export function CopyValue({ value, label, className }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="text-muted-foreground">—</span>;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      notify.error("Couldn't copy. Select the text and copy it instead.");
    }
  };

  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-1.5", className)}>
      <span className="truncate font-mono text-xs text-foreground" title={value}>
        {value}
      </span>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={copied ? `${label} copied` : `Copy ${label}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </span>
  );
}
