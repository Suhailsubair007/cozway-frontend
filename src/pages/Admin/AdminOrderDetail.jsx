/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { notify } from "@/lib/notify";
import { AlertTriangle, ArrowLeft, Loader2 } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import { ErrorState, NotFoundState } from "@/ReuseComponets/Admin/common/States";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import { formatCurrency, formatDateTime, formatLabel } from "@/utils/format";
import {
  CopyValue,
  PaymentStatusBadge,
  methodLabel,
} from "@/ReuseComponets/Admin/payments/paymentDisplay";

const OBJECT_ID = /^[a-f\d]{24}$/i;

const ORDER_STATUSES = ["pending", "shipped", "delivered", "cancelled", "returned"];

// Must match ALLOWED_STATUS_CHANGES in the backend's Admin/orderController.js.
// Delivered, cancelled and returned are final; returns go through the
// return request flow on the Orders page.
const allowedNextStatuses = {
  pending: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
  returned: [],
};

const FINAL_STATUS_HINTS = {
  delivered: "Delivered items can't change status. Returns are handled from the Orders page.",
  cancelled: "Cancelled items can't change status.",
  returned: "Returned items can't change status.",
};

// One fulfilment status for the whole order: the items' shared status, or
// "mixed" with a count per status. Same rule as the Orders list.
const fulfilmentOf = (items = []) => {
  if (items.length === 0) return { status: null, summary: "" };
  const counts = items.reduce((acc, item) => {
    acc[item.order_status] = (acc[item.order_status] || 0) + 1;
    return acc;
  }, {});
  const statuses = Object.keys(counts);
  if (statuses.length === 1) return { status: statuses[0], summary: "" };
  return {
    status: "mixed",
    summary: statuses.map((status) => `${counts[status]} ${status}`).join(", "),
  };
};

const productName = (item) => item?.product?.name ?? "this item";

const lineTotalOf = (item) =>
  typeof item.totalProductPrice === "number"
    ? item.totalProductPrice
    : (item.price ?? 0) * (item.quantity ?? 0);

// Title, text and buttons for the confirmation before an item's status changes.
const confirmCopyFor = (item, newStatus, order) => {
  const name = productName(item);
  switch (newStatus) {
    case "cancelled":
      return {
        title: `Cancel ${name}?`,
        description:
          "The item goes back into stock and, if the customer has paid, the amount is refunded to their wallet. This can't be undone.",
        confirmLabel: "Cancel item",
        cancelLabel: "Keep item",
        destructive: true,
      };
    case "delivered": {
      const collectsCash =
        order?.payment_method === "Cash on Delivery" && order?.payment_status !== "Paid";
      return {
        title: `Mark ${name} as delivered?`,
        description: `${collectsCash ? "The cash on delivery payment will be marked as paid. " : ""}This can't be undone.`,
        confirmLabel: "Mark as delivered",
        cancelLabel: "Cancel",
        destructive: false,
      };
    }
    case "shipped":
      return {
        title: `Mark ${name} as shipped?`,
        description:
          "The customer will see this item as shipped. You can still mark it delivered or cancel it later.",
        confirmLabel: "Mark as shipped",
        cancelLabel: "Cancel",
        destructive: false,
      };
    default:
      return {
        title: `Mark ${name} as ${formatLabel(newStatus).toLowerCase()}?`,
        description: "",
        confirmLabel: "Update status",
        cancelLabel: "Cancel",
        destructive: false,
      };
  }
};

function SectionCard({ title, children, contentClassName = "space-y-1 text-sm" }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  );
}

function SummaryRow({ label, value, strong = false }) {
  return (
    <div
      className={
        strong
          ? "flex justify-between gap-4 font-medium text-foreground"
          : "flex justify-between gap-4 text-muted-foreground"
      }
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading order">
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-20" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="flex gap-4">
              <Skeleton className="h-20 w-16 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminOrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  // RazorPay orders: our record of the Razorpay payment (Payments page).
  const [payment, setPayment] = useState(null);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | notfound | error
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const [pendingChange, setPendingChange] = useState(null); // { item, newStatus }
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const updatingRef = useRef(false);

  // Back to the same page of the orders list the admin came from.
  const backTo = `/admin/orders${location.state?.fromSearch ?? ""}`;

  // `silent` refreshes in place (after a status change) without replacing the
  // page with a skeleton.
  const fetchOrderDetail = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoadState("loading");
      try {
        const response = await axiosInstance.get(`/admin/order/${id}`);
        const data = response.data.order;
        if (!data) {
          setLoadState("notfound");
          return;
        }
        setOrder(data);
        setPayment(response.data.payment ?? null);
        setLoadState("ready");
      } catch (error) {
        console.error("Error fetching order:", error);
        if (silent) {
          notify.error("Couldn't refresh this order. Reload the page to see the latest status.");
          return;
        }
        const status = error.response?.status;
        // A malformed ID makes the backend answer 500, not 404.
        const isMissing =
          status === 400 || status === 404 || (status === 500 && !OBJECT_ID.test(id ?? ""));
        setLoadState(isMissing ? "notfound" : "error");
      }
    },
    [id]
  );

  useEffect(() => {
    fetchOrderDetail();
  }, [fetchOrderDetail]);

  const requestStatusChange = (item, newStatus) => {
    if (newStatus === item.order_status) return;
    setPendingChange({ item, newStatus });
    setIsConfirmOpen(true);
  };

  const updateOrderStatus = async () => {
    if (!pendingChange || !order || updatingRef.current) return;
    const { item, newStatus } = pendingChange;
    updatingRef.current = true;
    setUpdatingItemId(item._id);
    try {
      await axiosInstance.patch(`/admin/orders/${order._id}/status`, {
        newStatus,
        itemId: item._id,
      });
      await fetchOrderDetail({ silent: true });
      notify.success(
        `${item.product?.name ?? "Item"} marked as ${formatLabel(newStatus).toLowerCase()}.`
      );
      setIsConfirmOpen(false);
    } catch (error) {
      console.error("Error updating order status:", error);
      notify.error(
        error.response?.data?.error || "Couldn't update the item status. Try again."
      );
      setIsConfirmOpen(false);
      // Show the current status again, in case someone else changed it.
      fetchOrderDetail({ silent: true });
    } finally {
      updatingRef.current = false;
      setUpdatingItemId(null);
    }
  };

  const backButton = (
    <Button asChild variant="outline">
      <Link to={backTo}>
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
        Back to orders
      </Link>
    </Button>
  );

  if (loadState !== "ready" || !order) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Order details"
          breadcrumbs={[{ label: "Orders", to: backTo }, { label: "Order details" }]}
          actions={backButton}
        />
        {loadState === "notfound" ? (
          <NotFoundState
            title="Order not found"
            description="There's no order with this ID. It may have been deleted, or the link is wrong."
            backTo={backTo}
            backLabel="Back to orders"
          />
        ) : loadState === "error" ? (
          <ErrorState
            title="Couldn't load this order"
            description="The order didn't load. Check your connection and try again."
            onRetry={() => fetchOrderDetail()}
          />
        ) : (
          <DetailSkeleton />
        )}
      </div>
    );
  }

  const isPaymentFailed = order.payment_status === "Failed";
  // A Razorpay order not paid yet (no payment, or the last one failed). It
  // mustn't ship, but its stock is held, so the only change allowed is
  // cancelling (the backend enforces this). Only the server marks it paid,
  // once Razorpay confirms the payment.
  const isUnpaid =
    order.payment_method === "RazorPay" && ["Pending", "Failed"].includes(order.payment_status);

  const isStatusDisabled = (currentStatus, status) =>
    status !== currentStatus &&
    (!(allowedNextStatuses[currentStatus] || []).includes(status) ||
      (isUnpaid && status !== "cancelled"));

  const canChangeStatus = (currentStatus) =>
    ORDER_STATUSES.some(
      (status) => status !== currentStatus && !isStatusDisabled(currentStatus, status)
    );

  const statusHintFor = (currentStatus) => {
    if (FINAL_STATUS_HINTS[currentStatus]) return FINAL_STATUS_HINTS[currentStatus];
    if (isUnpaid) return "Not paid yet: this item can only be cancelled.";
    if (currentStatus === "shipped") return "Shipped items can't go back to pending.";
    return "";
  };

  const fulfilment = fulfilmentOf(order.order_items);
  const address = order.shipping_address ?? {};
  const addressLines = [
    address.address,
    address.landmark,
    [address.city, address.district].filter(Boolean).join(", "),
    [address.state, address.pincode].filter(Boolean).join(" – "),
  ].filter(Boolean);

  const confirmCopy = pendingChange
    ? confirmCopyFor(pendingChange.item, pendingChange.newStatus, order)
    : { title: "", description: "", confirmLabel: "Confirm", cancelLabel: "Cancel" };
  const isUpdating = updatingItemId !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.order_id}`}
        description={`Placed on ${formatDateTime(order.placed_at)}`}
        breadcrumbs={[{ label: "Orders", to: backTo }, { label: order.order_id }]}
        actions={
          <>
            {fulfilment.status === "mixed" ? (
              <StatusBadge status="mixed" label={`Mixed: ${fulfilment.summary}`} tone="neutral" />
            ) : (
              fulfilment.status && <StatusBadge status={fulfilment.status} />
            )}
            {backButton}
          </>
        }
      />

      <div className="space-y-6 animate-in fade-in-0 duration-300 motion-reduce:animate-none">
        {isUnpaid && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>
              {isPaymentFailed
                ? "The customer's payment for this order failed."
                : "This order is waiting for the customer's online payment."}{" "}
              Until it&apos;s paid, items can only be cancelled, which puts them back in stock.
              Unpaid orders are cancelled automatically when the time to pay runs out.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <SectionCard title="Customer">
            <p className="font-medium text-foreground">{address.name || "Unknown customer"}</p>
            {address.phone && <p className="text-muted-foreground">{address.phone}</p>}
            {address.alternatePhone && (
              <p className="text-muted-foreground">Alt. {address.alternatePhone}</p>
            )}
          </SectionCard>

          <SectionCard title="Shipping address">
            {addressLines.length > 0 ? (
              addressLines.map((line) => (
                <p key={line} className="text-muted-foreground">
                  {line}
                </p>
              ))
            ) : (
              <p className="text-muted-foreground">No address on this order</p>
            )}
          </SectionCard>

          <SectionCard title="Payment" contentClassName="space-y-2 text-sm">
            <p className="font-medium text-foreground">{order.payment_method}</p>
            <StatusBadge status={order.payment_status} />
            {payment && (
              <div className="space-y-1.5 border-t pt-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Razorpay</span>
                  <PaymentStatusBadge status={payment.status} />
                </div>
                {payment.method && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Method</span>
                    <span>{methodLabel(payment.method)}</span>
                  </div>
                )}
                {payment.paid_at && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Paid</span>
                    <span>{formatDateTime(payment.paid_at)}</span>
                  </div>
                )}
                <CopyValue
                  value={payment.razorpay_payment_id || payment.razorpay_order_id}
                  label="Razorpay ID"
                />
                <Link
                  to={`/admin/payments/${payment._id}`}
                  className="block text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View payment details
                </Link>
              </div>
            )}
            {order.coupon && (
              <p className="text-muted-foreground">
                Coupon <span className="font-mono text-xs text-foreground">{order.coupon}</span>
              </p>
            )}
          </SectionCard>

          <SectionCard title="Summary" contentClassName="space-y-2 text-sm">
            <SummaryRow label="Items total" value={formatCurrency(order.total_amount)} />
            <SummaryRow label="Discount" value={`−${formatCurrency(order.total_discount)}`} />
            {order.coupon_discount > 0 && (
              <SummaryRow
                label={order.coupon ? `Coupon (${order.coupon})` : "Coupon"}
                value={`−${formatCurrency(order.coupon_discount)}`}
              />
            )}
            <SummaryRow label="Shipping" value={formatCurrency(order.shipping_fee)} />
            <Separator />
            <SummaryRow
              label="Grand total"
              value={formatCurrency(order.total_price_with_discount)}
              strong
            />
          </SectionCard>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Items ({order.order_items.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y border-t">
              {order.order_items.map((item) => {
                const hint = statusHintFor(item.order_status);
                const selectId = `status-${item._id}`;
                const hintId = `${selectId}-hint`;
                const isThisUpdating = updatingItemId === item._id;
                const request = item.return_request ?? {};
                const details = [
                  item.product?.category?.name,
                  item.selectedSize && `Size ${item.selectedSize}`,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <li
                    key={item._id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-6"
                  >
                    <div className="flex min-w-0 flex-1 gap-4">
                      <ImageWithFallback
                        src={item.product?.images?.[0]}
                        alt={item.product?.name ?? "Product"}
                        width={64}
                        className="h-20 w-16 shrink-0 rounded-md border"
                      />
                      <div className="min-w-0 flex-1 space-y-1 text-sm">
                        <p className="font-medium text-foreground">
                          {item.product?.name ?? "Product no longer available"}
                        </p>
                        {details && <p className="text-muted-foreground">{details}</p>}
                        <p className="tabular-nums text-muted-foreground">
                          {item.quantity} × {formatCurrency(item.price)}
                        </p>
                        {request.is_requested && (
                          <div className="space-y-1 pt-1">
                            {!request.is_response_send ? (
                              <StatusBadge status="return requested" label="Return requested" />
                            ) : request.is_approved ? (
                              <StatusBadge status="approved" label="Return approved" />
                            ) : (
                              <StatusBadge status="rejected" label="Return rejected" />
                            )}
                            {request.reason && (
                              <p className="text-muted-foreground">Reason: {request.reason}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:w-60 sm:shrink-0">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={item.order_status} />
                        <span className="text-sm font-medium tabular-nums text-foreground">
                          {formatCurrency(lineTotalOf(item))}
                        </span>
                      </div>
                      <Label htmlFor={selectId} className="pt-1 text-xs text-muted-foreground">
                        Item status
                      </Label>
                      <div className="flex items-center gap-2">
                        <Select
                          value={item.order_status}
                          onValueChange={(newStatus) => requestStatusChange(item, newStatus)}
                          disabled={isUpdating || !canChangeStatus(item.order_status)}
                        >
                          <SelectTrigger
                            id={selectId}
                            aria-describedby={hint ? hintId : undefined}
                          >
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            {ORDER_STATUSES.map((status) => (
                              <SelectItem
                                key={status}
                                value={status}
                                disabled={isStatusDisabled(item.order_status, status)}
                              >
                                {formatLabel(status)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {isThisUpdating && (
                          <Loader2
                            className="h-4 w-4 shrink-0 animate-spin text-muted-foreground"
                            aria-label="Updating status"
                          />
                        )}
                      </div>
                      {hint && (
                        <p id={hintId} className="text-xs text-muted-foreground">
                          {hint}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={confirmCopy.title}
        description={confirmCopy.description || undefined}
        confirmLabel={isUpdating ? "Updating…" : confirmCopy.confirmLabel}
        cancelLabel={confirmCopy.cancelLabel}
        destructive={confirmCopy.destructive}
        loading={isUpdating}
        onConfirm={updateOrderStatus}
      />
    </div>
  );
}
