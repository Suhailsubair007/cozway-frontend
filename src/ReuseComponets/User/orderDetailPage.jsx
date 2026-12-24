/* eslint-disable react/prop-types */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { notify } from "@/lib/notify";
import { AlertCircle, ArrowLeft, FileText, Loader2, Package, Undo2, X } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import EmptyState from "./EmptyState";
import ReturnPopup, { RETURN_REASONS } from "./ReturnPopup";
import RetryPayment from "./Payment/RetryPayment";
import { formatPrice } from "./shop/productDisplay";
import {
  StatusBadge,
  arrivingBy,
  awaitingPayment,
  formatOrderDate,
  itemStatus,
  orderStatus,
  paymentMethodLabel,
  paymentStatus,
  plural,
} from "./orders/orderDisplay";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const textButton = cn(
  "inline-flex items-center gap-1.5 rounded text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
  focusRing
);

const amount = (value) => Number(value) || 0;

const reasonLabel = (reason) =>
  RETURN_REASONS.find((option) => option.value === reason)?.label ?? reason;

// Same rules as the backend (Helper/orderHelpers.js): a wallet order and a
// paid Razorpay order are refunded to the wallet when an item is cancelled;
// the refund is the item's price less its share of the coupon.
const isPaid = (order) =>
  order.payment_method === "Wallet" ||
  (order.payment_method === "RazorPay" && order.payment_status === "Paid");

const refundFor = (order, item) => {
  const line = amount(item.totalProductPrice);
  const coupon = amount(order.coupon_discount);
  const allLines = order.order_items.reduce((sum, each) => sum + amount(each.totalProductPrice), 0);
  return coupon && allLines ? line - coupon * (line / allLines) : line;
};

// An unpaid Razorpay order can be cancelled too: nothing is refunded, as
// nothing was paid, and its stock goes back.
const canCancel = (order, item) =>
  item.order_status === "pending" && !item.return_request?.is_requested;

const canReturn = (item) =>
  item.order_status === "delivered" && !item.return_request?.is_requested;

function OrderItem({ order, item, busy, onCancel, onReturn }) {
  const product = item.product ?? {};
  const name = product.name ?? "Product no longer available";
  const productUrl = product._id ? `/product/${product._id}` : null;
  const image = product.images?.[0];
  const quantity = amount(item.quantity);
  const unit = amount(item.price);
  const status = itemStatus(item);
  const request = item.return_request;

  return (
    <li className={cn("flex gap-4 py-4 transition-opacity", busy && "opacity-60")}>
      <div className="aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
        {image &&
          (productUrl ? (
            <Link to={productUrl} tabIndex={-1} aria-hidden="true">
              <img
                src={image}
                alt=""
                loading="lazy"
                decoding="async"
                className={cn(
                  "h-full w-full object-cover",
                  item.order_status === "cancelled" && "opacity-60"
                )}
              />
            </Link>
          ) : (
            <img src={image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          ))}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {productUrl ? (
              <Link
                to={productUrl}
                className={cn("line-clamp-2 rounded text-sm font-medium text-foreground hover:underline", focusRing)}
              >
                {name}
              </Link>
            ) : (
              <p className="line-clamp-2 text-sm font-medium text-foreground">{name}</p>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">
              Size {item.selectedSize} · Qty {quantity}
              {quantity > 1 && ` · ${formatPrice(unit)} each`}
            </p>
          </div>
          <p className="shrink-0 text-sm font-semibold text-foreground">{formatPrice(unit * quantity)}</p>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusBadge status={status} />
          {canCancel(order, item) && (
            <button type="button" onClick={() => onCancel(item)} disabled={busy} className={textButton}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel item
            </button>
          )}
          {canReturn(item) && (
            <button type="button" onClick={() => onReturn(item)} disabled={busy} className={textButton}>
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Return item
            </button>
          )}
        </div>
        {request?.is_requested && request.reason && (
          <p className="mt-1.5 text-xs text-muted-foreground">Reason: {reasonLabel(request.reason)}</p>
        )}
      </div>
    </li>
  );
}

function DetailCard({ title, children }) {
  return (
    <div className="rounded-xl border p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

function PriceRow({ label, value, valueClassName }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-foreground", valueClassName)}>{value}</dd>
    </div>
  );
}

// Same sections and sizes as the loaded order, so nothing jumps when it arrives.
function OrderDetailSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-5 w-24 animate-pulse rounded bg-muted" />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div className="space-y-2">
          <div className="h-6 w-56 max-w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-44 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-9 w-40 animate-pulse rounded-full bg-muted" />
      </div>
      <ul className="divide-y border-b">
        {[0, 1].map((i) => (
          <li key={i} className="flex gap-4 py-4">
            <div className="aspect-[3/4] w-16 animate-pulse rounded-lg bg-muted" />
            <div className="flex-1 space-y-2 pt-0.5">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
              <div className="!mt-3 h-5 w-24 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="h-4 w-14 animate-pulse rounded bg-muted" />
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const headingId = useId();
  const userInfo = useSelector((state) => state.user.userInfo);
  const userId = userInfo.id;
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | notfound | error
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState(null);
  // The item stays set after a dialog closes, so its text doesn't change
  // while the dialog fades out.
  const [cancelItem, setCancelItem] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnItem, setReturnItem] = useState(null);
  const [returnOpen, setReturnOpen] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const cancelling = useRef(false);

  const loadOrder = useCallback(
    async (signal) => {
      const { data } = await axiosInstance.get(`/users/order/${id}`, { signal });
      return data.order;
    },
    [id]
  );

  // Skeleton until the order arrives; a newer request cancels the older one.
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    loadOrder(controller.signal)
      .then((data) => {
        setOrder(data ?? null);
        setStatus(data ? "ready" : "notfound");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Error fetching order:", error);
        setStatus([400, 404].includes(error.response?.status) ? "notfound" : "error");
      });
    return () => controller.abort();
  }, [loadOrder, reloadKey]);

  // After a cancel, return or payment: refresh in place, without the skeleton.
  const refreshOrder = async () => {
    try {
      const data = await loadOrder();
      if (data) setOrder(data);
    } catch (error) {
      console.error("Error refreshing order:", error);
    }
  };

  const askCancel = (item) => {
    setCancelItem(item);
    setCancelOpen(true);
  };

  const confirmCancel = async () => {
    const item = cancelItem;
    setCancelOpen(false);
    if (!item || cancelling.current) return;
    cancelling.current = true;
    setBusyId(item._id);
    try {
      await axiosInstance.patch(`/users/order/${id}/cancel/${item._id}`, { userId });
      await refreshOrder();
      notify.success("Item cancelled");
    } catch (error) {
      console.error("Error cancelling item:", error);
      notify.error(error.response?.data?.message ?? "Couldn't cancel the item. Please try again.");
      if (error.response?.status === 409) refreshOrder();
    } finally {
      cancelling.current = false;
      setBusyId(null);
    }
  };

  const askReturn = (item) => {
    setReturnItem(item);
    setReturnOpen(true);
  };

  const confirmReturn = async (reason, comments) => {
    const item = returnItem;
    if (!item) return false;
    try {
      await axiosInstance.post(`/users/order/${id}/return/${item._id}`, {
        returnReason: reason,
        returnComments: comments,
      });
      await refreshOrder();
      notify.success("Return requested. We'll let you know once it's reviewed.");
      setReturnOpen(false);
      return true;
    } catch (error) {
      console.error("Error requesting return:", error);
      notify.error(error.response?.data?.message ?? "Couldn't send the return request. Please try again.");
      return false;
    }
  };

  const downloadInvoice = async () => {
    if (downloadingInvoice) return;
    setDownloadingInvoice(true);
    try {
      const response = await axiosInstance.post(
        "/users/invoice",
        { orderId: id, userId },
        { responseType: "blob", headers: { Accept: "application/pdf" } }
      );
      const blob = new Blob([response.data], { type: "application/pdf" });
      // file-saver loads only when an invoice is actually downloaded.
      const { saveAs } = await import("file-saver");
      saveAs(blob, `invoice-${order.order_id}.pdf`);
      notify.success("Invoice downloaded");
    } catch (error) {
      console.error("Error downloading invoice:", error);
      notify.error("Couldn't download the invoice. Please try again.");
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const backButton = (
    <Button asChild variant="outline" className="h-10 rounded-full px-5">
      <Link to="/profile/orders">Back to my orders</Link>
    </Button>
  );

  if (status === "loading") return <OrderDetailSkeleton />;
  if (status === "notfound") {
    return (
      <EmptyState icon={Package} title="We couldn't find this order" actions={backButton}>
        It may have been placed from another account, or the link is wrong.
      </EmptyState>
    );
  }
  if (status === "error" || !order) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load this order"
        actions={
          <>
            <Button className="h-10 rounded-full px-5" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
            {backButton}
          </>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  }

  const items = order.order_items ?? [];
  const itemCount = items.reduce((sum, item) => sum + amount(item.quantity), 0);
  const arriving = arrivingBy(order);
  const address = order.shipping_address ?? {};
  const place = [address.city, address.district, address.state].filter(Boolean).join(", ");
  const couponDiscount = amount(order.coupon_discount);
  const shippingFee = amount(order.shipping_fee);
  const saved = amount(order.total_discount);
  const unpaid = awaitingPayment(order);

  return (
    <section aria-labelledby={headingId}>
      <Link
        to="/profile/orders"
        className={cn(
          "inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors hover:text-foreground",
          focusRing
        )}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        My orders
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div className="min-w-0">
          <h2 id={headingId} className="break-all text-lg font-semibold text-foreground">
            Order #{order.order_id}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Placed {formatOrderDate(order.placed_at)} · {plural(itemCount, "item")}
            {arriving && (
              <>
                {" · "}
                <span className="font-medium text-foreground">Arriving by {arriving}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={orderStatus(order)} />
          <Button
            variant="outline"
            className="h-9 rounded-full px-4"
            onClick={downloadInvoice}
            disabled={downloadingInvoice}
          >
            {downloadingInvoice ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            Invoice
          </Button>
        </div>
      </div>

      <ul aria-label="Items in this order" className="divide-y border-b">
        {items.map((item) => (
          <OrderItem
            key={item._id}
            order={order}
            item={item}
            busy={busyId === item._id}
            onCancel={askCancel}
            onReturn={askReturn}
          />
        ))}
      </ul>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DetailCard title="Delivery address">
          <address className="text-sm not-italic leading-relaxed text-muted-foreground">
            {address.name && <span className="block font-medium text-foreground">{address.name}</span>}
            {address.address}
            {address.landmark && `, near ${address.landmark}`}
            {(place || address.pincode) && <br />}
            {place}
            {address.pincode && `${place ? " – " : ""}${address.pincode}`}
            {address.phone && (
              <span className="mt-1.5 block text-foreground">
                {address.phone}
                {address.alternatePhone && `, ${address.alternatePhone}`}
              </span>
            )}
          </address>
        </DetailCard>

        <DetailCard title="Payment">
          <p className="text-sm text-foreground">{paymentMethodLabel(order.payment_method)}</p>
          <StatusBadge
            status={paymentStatus(order.payment_status, order.payment_method)}
            className="mt-2"
          />
          {unpaid && (
            <>
              <p className="mt-2 text-xs text-muted-foreground">
                Pay now to confirm this order. Unpaid orders are cancelled after a short while.
              </p>
              <RetryPayment
                className="mt-3"
                buttonName="Pay now"
                orderId={order._id}
                onPaid={refreshOrder}
              />
            </>
          )}
        </DetailCard>

        <DetailCard title="Price details">
          <dl className="space-y-2 text-sm">
            <PriceRow label={`Items (${itemCount})`} value={formatPrice(amount(order.total_amount))} />
            {couponDiscount > 0 && (
              <PriceRow
                label={order.coupon ? `Coupon (${order.coupon})` : "Coupon"}
                value={`−${formatPrice(couponDiscount)}`}
                valueClassName="text-success"
              />
            )}
            <PriceRow
              label="Delivery"
              value={shippingFee ? formatPrice(shippingFee) : "Free"}
              valueClassName={shippingFee ? undefined : "text-success"}
            />
            <div className="flex items-baseline justify-between gap-4 border-t pt-2.5">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-semibold text-foreground">
                {formatPrice(amount(order.total_price_with_discount))}
              </dd>
            </div>
          </dl>
          {saved > 0 && (
            <p className="mt-2 text-xs font-medium text-success">
              You saved {formatPrice(saved)} on this order
            </p>
          )}
        </DetailCard>
      </div>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this item?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelItem &&
                (isPaid(order)
                  ? `${cancelItem.product?.name ?? "This item"} will be cancelled and ${formatPrice(
                      refundFor(order, cancelItem)
                    )} goes back to your Cozway wallet.`
                  : `${cancelItem.product?.name ?? "This item"} will be cancelled. You haven't been charged for it.`)}{" "}
              This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancel}>Cancel item</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ReturnPopup
        open={returnOpen}
        onOpenChange={setReturnOpen}
        onSubmit={confirmReturn}
        itemName={returnItem?.product?.name}
      />
    </section>
  );
}
