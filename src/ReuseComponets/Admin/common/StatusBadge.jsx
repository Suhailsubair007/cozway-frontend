/* eslint-disable react/prop-types */
import { cn } from "@/lib/utils";
import { formatLabel } from "@/utils/format";

// Colour tones for statuses. Always shown with a text label, never colour alone.
const TONES = {
  success: "bg-success/10 text-success ring-success/20",
  warning: "bg-warning/10 text-warning ring-warning/25",
  danger: "bg-destructive/10 text-destructive ring-destructive/20",
  info: "bg-info/10 text-info ring-info/20",
  neutral: "bg-muted text-muted-foreground ring-border",
};

// Which tone each known status uses, so the same status looks the same on
// every page. Keys are lower case.
const STATUS_TONES = {
  // order items
  pending: "warning",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
  returned: "neutral",
  // payments
  paid: "success",
  failed: "danger",
  refunded: "neutral",
  // listings, customers, coupons, offers
  listed: "success",
  active: "success",
  unlisted: "neutral",
  inactive: "neutral",
  blocked: "danger",
  expired: "neutral",
  scheduled: "info",
  // returns
  "return requested": "warning",
  approved: "success",
  rejected: "danger",
};

const statusTone = (status) =>
  STATUS_TONES[String(status ?? "").toLowerCase()] ?? "neutral";

// Pill with a coloured dot and the status text, e.g. <StatusBadge status="pending" />.
// Pass `tone` to override the colour and `label` to override the text.
export default function StatusBadge({ status, label, tone, className }) {
  const resolvedTone = tone ?? statusTone(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONES[resolvedTone] ?? TONES.neutral,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {label ?? formatLabel(status)}
    </span>
  );
}
