/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { cn } from "@/lib/utils";

// Shared by My orders and the order's page, so both describe an order the
// same way.

export const formatOrderDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

const TONES = {
  success: "bg-success/10 text-success",
  progress: "bg-info/10 text-info",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  muted: "bg-neutral-100 text-muted-foreground",
};

const ITEM_STATUS = {
  pending: { label: "Processing", tone: "progress" },
  shipped: { label: "Shipped", tone: "progress" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "muted" },
  returned: { label: "Returned", tone: "muted" },
};

// One item's status, with its return request if it has one.
export function itemStatus(item) {
  const request = item.return_request;
  if (item.order_status !== "returned" && request?.is_requested) {
    if (!request.is_response_send) return { label: "Return requested", tone: "warning" };
    return request.is_approved
      ? { label: "Return approved", tone: "success" }
      : { label: "Return declined", tone: "danger" };
  }
  return ITEM_STATUS[item.order_status] ?? ITEM_STATUS.pending;
}

// A Razorpay order that still waits for its payment: none has arrived yet
// (Pending) or the last try failed (Failed). The customer can pay for it
// until the server cancels it; its items show as cancelled then.
export const awaitingPayment = (order) =>
  order.payment_method === "RazorPay" &&
  ["Pending", "Failed"].includes(order.payment_status) &&
  (order.order_items ?? []).some((item) => item.order_status !== "cancelled");

// The order as a whole. An order has no status of its own: it comes from its
// items (cancelled ones aside) and its payment.
export function orderStatus(order) {
  const live = (order.order_items ?? []).filter((item) => item.order_status !== "cancelled");
  if (live.length === 0) return ITEM_STATUS.cancelled;
  if (order.payment_status === "Failed") return { label: "Payment failed", tone: "danger" };
  if (awaitingPayment(order)) return { label: "Awaiting payment", tone: "warning" };
  const all = (...statuses) => live.every((item) => statuses.includes(item.order_status));
  const any = (status) => live.some((item) => item.order_status === status);
  if (all("returned")) return ITEM_STATUS.returned;
  if (all("delivered", "returned")) return ITEM_STATUS.delivered;
  if (any("shipped")) return ITEM_STATUS.shipped;
  if (any("delivered")) return { label: "Partly delivered", tone: "progress" };
  return ITEM_STATUS.pending;
}

// "Arriving by" date while the order is on its way and the date is still
// ahead; null otherwise.
export function arrivingBy(order) {
  const { label } = orderStatus(order);
  if (label !== "Processing" && label !== "Shipped" && label !== "Partly delivered") return null;
  if (!order.delivery_by || new Date(order.delivery_by) < new Date()) return null;
  return formatOrderDate(order.delivery_by);
}

const PAYMENT_METHOD = {
  RazorPay: "Online (Razorpay)",
  Wallet: "Cozway wallet",
  "Cash on Delivery": "Cash on delivery",
};
export const paymentMethodLabel = (method) => PAYMENT_METHOD[method] ?? method;

const PAYMENT_STATUS = {
  Paid: { label: "Paid", tone: "success" },
  Pending: { label: "Pay on delivery", tone: "muted" },
  Failed: { label: "Payment failed", tone: "danger" },
  Refunded: { label: "Refunded", tone: "muted" },
};
// Pending means "pay on delivery" for cash orders, but "not paid yet" for Razorpay.
export const paymentStatus = (status, method) =>
  method === "RazorPay" && status === "Pending"
    ? { label: "Awaiting payment", tone: "warning" }
    : PAYMENT_STATUS[status] ?? { label: status, tone: "muted" };

export function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONES[status.tone] ?? TONES.muted,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status.label}
    </span>
  );
}
