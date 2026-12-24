/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Heart,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { notifyCountsChanged } from "@/utils/storeEvents";
import { Button } from "@/components/ui/button";
import EmptyState from "./EmptyState";
import { finalPrice, formatPrice } from "./shop/productDisplay";

// The backend's limit per cart line (cartController).
const MAX_QUANTITY = 5;
const LOW_STOCK = 5;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;
const percentOff = (listPrice, price) =>
  listPrice > price ? Math.round(((listPrice - price) / listPrice) * 100) : 0;

// A cart line from /users/cart in the shape the page shows. The price is the
// same as the backend's: the offer price less the product's offer %.
const toLine = (item) => {
  const product = item.productId;
  const stock = product.sizes?.find((s) => s.size === item.size)?.stock ?? 0;
  const unit = finalPrice({ offerPrice: item.offerPrice ?? item.price, offer: product.offer });
  return {
    id: item._id,
    productId: product._id,
    name: product.name,
    image: product.images?.[0],
    category: product.category?.name,
    size: item.size,
    quantity: item.quantity,
    stock,
    soldOut: stock === 0 || item.quantity === 0,
    unit,
    listPrice: Math.max(Number(item.price) || 0, unit),
    maxQuantity: Math.min(stock, MAX_QUANTITY),
  };
};

function QuantityStepper({ line, busy, onChange }) {
  const button =
    "flex h-full w-9 items-center justify-center text-foreground/80 transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35";
  return (
    <div
      role="group"
      aria-label={`Quantity of ${line.name}`}
      className="inline-flex h-9 items-center overflow-hidden rounded-full border"
    >
      <button
        type="button"
        onClick={() => onChange(line, "decrease")}
        disabled={busy || line.quantity <= 1}
        aria-label="Decrease quantity"
        className={cn(button, focusRing)}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="flex w-8 justify-center text-sm font-medium tabular-nums" aria-live="polite">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Updating" /> : line.quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(line, "increase")}
        disabled={busy || line.quantity >= line.maxQuantity}
        aria-label="Increase quantity"
        className={cn(button, focusRing)}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function CartLine({ line, busy, onQuantity, onRemove, onMoveToWishlist }) {
  const discount = percentOff(line.listPrice, line.unit);
  const atLimit = !line.soldOut && line.quantity >= line.maxQuantity;
  const productUrl = `/product/${line.productId}`;
  const textButton = cn(
    "inline-flex items-center gap-1.5 rounded text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
    focusRing
  );

  return (
    <li className={cn("flex gap-4 py-5 transition-opacity sm:gap-5", busy && "opacity-60")}>
      <Link to={productUrl} tabIndex={-1} aria-hidden="true" className="shrink-0">
        <div className="aspect-[3/4] w-20 overflow-hidden rounded-lg bg-muted sm:w-24">
          {line.image && (
            <img
              src={line.image}
              alt=""
              decoding="async"
              className={cn("h-full w-full object-cover", line.soldOut && "opacity-60")}
            />
          )}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={productUrl}
              className={cn(
                "line-clamp-2 rounded text-sm font-medium text-foreground hover:underline sm:text-[15px]",
                focusRing
              )}
            >
              {line.name}
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Size {line.size}
              {line.category && ` · ${line.category}`}
            </p>
          </div>
          {!line.soldOut && (
            <p className="shrink-0 text-sm font-semibold text-foreground sm:text-[15px]">
              {formatPrice(line.unit * line.quantity)}
            </p>
          )}
        </div>

        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-xs">
          <span className="text-foreground">
            {formatPrice(line.unit)}
            {line.quantity > 1 && <span className="text-muted-foreground"> each</span>}
          </span>
          {discount > 0 && (
            <>
              <span className="text-muted-foreground line-through">
                <span className="sr-only">Was </span>
                {formatPrice(line.listPrice)}
              </span>
              <span className="font-medium text-success">{discount}% off</span>
            </>
          )}
        </p>

        {line.soldOut ? (
          <p className="mt-1 text-xs font-medium text-destructive">Out of stock</p>
        ) : (
          line.stock <= LOW_STOCK && (
            <p className="mt-1 text-xs font-medium text-warning">Only {line.stock} left</p>
          )
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-3">
          {!line.soldOut && (
            <div className="flex items-center gap-2">
              <QuantityStepper line={line} busy={busy} onChange={onQuantity} />
              {atLimit && (
                <span className="text-xs text-muted-foreground">
                  {line.maxQuantity === MAX_QUANTITY
                    ? `Max ${MAX_QUANTITY} per item`
                    : "No more in stock"}
                </span>
              )}
            </div>
          )}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onMoveToWishlist(line)}
              disabled={busy}
              className={textButton}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              Move to wishlist
            </button>
            <button type="button" onClick={() => onRemove(line)} disabled={busy} className={textButton}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

function OrderSummary({ itemCount, listTotal, total, canCheckout, onCheckout }) {
  const savings = listTotal - total;
  return (
    <section aria-labelledby="summary-heading" className="rounded-2xl bg-neutral-50 p-5 sm:p-6">
      <h2 id="summary-heading" className="text-base font-semibold text-foreground">
        Order summary
      </h2>
      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Price ({plural(itemCount, "item")})</dt>
          <dd className="text-foreground">{formatPrice(listTotal)}</dd>
        </div>
        {savings > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="text-success">−{formatPrice(savings)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="text-success">Free</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t pt-3.5">
          <dt className="font-semibold text-foreground">Total</dt>
          <dd className="text-lg font-semibold text-foreground">{formatPrice(total)}</dd>
        </div>
      </dl>
      {savings > 0 && (
        <p className="mt-1 text-right text-xs font-medium text-success">
          You save {formatPrice(savings)}
        </p>
      )}

      <Button
        className="mt-5 h-11 w-full rounded-full text-[15px]"
        onClick={onCheckout}
        disabled={!canCheckout}
      >
        Checkout
      </Button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3 w-3" aria-hidden="true" />
        Secure checkout · Apply coupons at checkout
      </p>
    </section>
  );
}

function CartSkeleton() {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10" aria-hidden="true">
      <ul className="divide-y border-y">
        {[0, 1].map((i) => (
          <li key={i} className="flex gap-4 py-5 sm:gap-5">
            <div className="aspect-[3/4] w-20 animate-pulse rounded-lg bg-muted sm:w-24" />
            <div className="flex-1 space-y-2.5 pt-1">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-9 w-28 animate-pulse rounded-full bg-muted" />
            </div>
          </li>
        ))}
      </ul>
      {/* The height of the loaded summary, so nothing jumps when it arrives. */}
      <div className="mt-8 h-[21rem] animate-pulse rounded-2xl bg-muted lg:mt-0" />
    </div>
  );
}

export default function ShoppingCart() {
  const navigate = useNavigate();
  const userId = useSelector((state) => state.user.userInfo?.id);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [busyId, setBusyId] = useState(null);
  const loaded = useRef(false);

  // A customer who has never added anything has no cart yet (404): that's an
  // empty cart, not an error. A failed reload after a change keeps the cart
  // on screen; only a failed first load shows the error page.
  const fetchCart = useCallback(async () => {
    try {
      const response = await axiosInstance.get(`/users/cart/${userId}`);
      setItems(response.data.cartItems?.products ?? []);
      setStatus("ready");
      loaded.current = true;
    } catch (error) {
      if (error.response?.status === 404) {
        setItems([]);
        setStatus("ready");
        loaded.current = true;
      } else {
        console.error("Error fetching cart:", error);
        if (loaded.current) notify.error("Couldn't refresh your cart. Please try again.");
        else setStatus("error");
      }
    }
  }, [userId]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Runs one change to a line, then reloads the cart so prices and stock
  // stay the server's.
  const runForLine = async (line, request, successMessage) => {
    setBusyId(line.id);
    try {
      await request();
      if (successMessage) notify.success(successMessage);
      await fetchCart();
      notifyCountsChanged();
    } catch (error) {
      console.error("Cart update failed:", error);
      notify.error(error.response?.data?.message ?? "Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const changeQuantity = (line, action) =>
    runForLine(line, () =>
      axiosInstance.patch(
        `/users/quantity/${action === "increase" ? "add" : "min"}/${userId}/${line.id}`
      )
    );

  const removeLine = (line) =>
    runForLine(
      line,
      () => axiosInstance.delete(`/users/delete/${userId}/${line.id}`),
      "Removed from your cart"
    );

  // Already in the wishlist is fine: it just leaves the cart.
  const moveToWishlist = (line) =>
    runForLine(
      line,
      async () => {
        try {
          await axiosInstance.post("/users/wishlist/add", { userId, id: line.productId });
        } catch (error) {
          if (error.response?.status !== 400) throw error;
        }
        await axiosInstance.delete(`/users/delete/${userId}/${line.id}`);
      },
      "Moved to your wishlist"
    );

  const lines = items.filter((item) => item.productId).map(toLine);
  const orderable = lines.filter((line) => !line.soldOut);
  const soldOutCount = lines.length - orderable.length;
  const itemCount = orderable.reduce((sum, line) => sum + line.quantity, 0);
  const listTotal = orderable.reduce((sum, line) => sum + line.listPrice * line.quantity, 0);
  const total = orderable.reduce((sum, line) => sum + line.unit * line.quantity, 0);

  let content;
  if (status === "loading") {
    content = <CartSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your cart"
        actions={
          <Button
            variant="outline"
            className="h-10 rounded-full px-5"
            onClick={() => {
              setStatus("loading");
              fetchCart();
            }}
          >
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else if (lines.length === 0) {
    content = (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        actions={
          <>
            <Button asChild className="h-10 rounded-full px-5">
              <Link to="/shop">Shop shirts</Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-full px-5">
              <Link to="/wishlist">View wishlist</Link>
            </Button>
          </>
        }
      >
        Shirts you add to your cart will show up here.
      </EmptyState>
    );
  } else {
    content = (
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10">
        <section aria-label="Items in your cart">
          {soldOutCount > 0 && (
            <p className="mb-4 flex items-start gap-2 rounded-lg bg-neutral-50 px-3.5 py-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
              {soldOutCount === 1
                ? "1 item is out of stock and won't be in your order. Remove it or move it to your wishlist."
                : `${soldOutCount} items are out of stock and won't be in your order. Remove them or move them to your wishlist.`}
            </p>
          )}
          <ul className="divide-y border-y">
            {lines.map((line) => (
              <CartLine
                key={line.id}
                line={line}
                busy={busyId === line.id}
                onQuantity={changeQuantity}
                onRemove={removeLine}
                onMoveToWishlist={moveToWishlist}
              />
            ))}
          </ul>
          <Link
            to="/shop"
            className={cn(
              "mt-4 inline-block rounded text-sm font-medium text-foreground underline underline-offset-4 hover:text-foreground/70",
              focusRing
            )}
          >
            Continue shopping
          </Link>
        </section>

        <div className="mt-8 lg:sticky lg:top-24 lg:mt-0">
          <OrderSummary
            itemCount={itemCount}
            listTotal={listTotal}
            total={total}
            canCheckout={itemCount > 0 && busyId === null}
            onCheckout={() => navigate("/checkout")}
          />
        </div>
      </div>
    );
  }

  const showCount = status === "ready" && lines.length > 0;
  return (
    <div className="container mx-auto px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-5 flex items-baseline gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Cart</h1>
        {showCount && (
          <span className="text-sm text-muted-foreground">{plural(lines.length, "item")}</span>
        )}
      </div>
      {content}
    </div>
  );
}
