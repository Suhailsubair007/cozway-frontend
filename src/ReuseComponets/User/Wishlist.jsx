/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Heart, Loader2, ShoppingBag, X } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { notifyCountsChanged } from "@/utils/storeEvents";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import EmptyState from "./EmptyState";
import { finalPrice, formatPrice } from "./shop/productDisplay";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

// A wishlist entry in the shape the page shows. Products deleted since they
// were saved come back as null and are skipped.
const toItem = (entry) => {
  const product = entry.product;
  const price = finalPrice(product);
  const sizes = product.sizes ?? [];
  return {
    id: product._id,
    name: product.name,
    image: product.images?.[0],
    category: product.category?.name,
    price,
    listPrice: Math.max(Number(product.price) || 0, price),
    sizes,
    inStock: sizes.some((size) => size.stock > 0),
  };
};

// "Move to cart" asks for the size in a small menu, then moves the shirt.
function MoveToCart({ item, busy, onMove }) {
  const [open, setOpen] = useState(false);

  if (!item.inStock) {
    return (
      <Button variant="outline" disabled className="h-9 w-full rounded-full text-sm">
        Out of stock
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" disabled={busy} className="h-9 w-full rounded-full text-sm">
          {busy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ShoppingBag className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Move to cart
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" sideOffset={8} className="w-auto max-w-[16rem] rounded-xl p-3">
        <p className="text-xs font-medium text-muted-foreground">Select a size</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {item.sizes.map((size) => {
            const soldOut = size.stock === 0;
            return (
              <button
                key={size.size}
                type="button"
                disabled={soldOut}
                onClick={() => {
                  setOpen(false);
                  onMove(item, size.size);
                }}
                aria-label={soldOut ? `${size.size}, out of stock` : `Size ${size.size}`}
                className={cn(
                  "h-9 min-w-9 rounded-full border px-3 text-sm font-medium transition-colors hover:border-foreground disabled:pointer-events-none disabled:text-muted-foreground disabled:line-through disabled:opacity-50",
                  focusRing
                )}
              >
                {size.size}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function WishlistCard({ item, busy, priority, onRemove, onMove }) {
  const discount =
    item.listPrice > item.price
      ? Math.round(((item.listPrice - item.price) / item.listPrice) * 100)
      : 0;
  const productUrl = `/product/${item.id}`;

  return (
    <li className={cn("flex flex-col transition-opacity", busy && "opacity-60")}>
      <div className="group relative">
        <Link
          to={productUrl}
          tabIndex={-1}
          aria-hidden="true"
          className="block aspect-[3/4] overflow-hidden rounded-xl bg-muted"
        >
          {item.image && (
            <img
              src={item.image}
              alt=""
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className={cn(
                "h-full w-full object-cover transition duration-500 ease-out motion-safe:group-hover:scale-[1.04]",
                !item.inStock && "opacity-60"
              )}
            />
          )}
        </Link>
        {!item.inStock && (
          <span className="absolute left-2 top-2 rounded-full bg-neutral-900/90 px-2.5 py-1 text-[11px] font-medium text-white">
            Sold out
          </span>
        )}
        <button
          type="button"
          onClick={() => onRemove(item)}
          disabled={busy}
          aria-label={`Remove ${item.name} from your wishlist`}
          title="Remove"
          className={cn(
            "absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-foreground/80 shadow-sm transition-colors hover:bg-white hover:text-foreground disabled:pointer-events-none",
            focusRing
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col px-0.5">
        <p className="line-clamp-1 text-xs text-muted-foreground">{item.category || "\u00a0"}</p>
        <Link
          to={productUrl}
          className={cn("line-clamp-1 rounded text-sm font-medium text-foreground hover:underline", focusRing)}
        >
          {item.name}
        </Link>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold text-foreground">{formatPrice(item.price)}</span>
          {discount > 0 && (
            <>
              <span className="text-xs text-muted-foreground line-through">
                <span className="sr-only">Was </span>
                {formatPrice(item.listPrice)}
              </span>
              <span className="text-xs font-medium text-success">{discount}% off</span>
            </>
          )}
        </p>
        <div className="mt-auto pt-3">
          <MoveToCart item={item} busy={busy} onMove={onMove} />
        </div>
      </div>
    </li>
  );
}

const gridClass =
  "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5";

function WishlistSkeleton() {
  return (
    <ul className={gridClass} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <li key={i}>
          <div className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
          <div className="mt-2.5 h-3 w-1/4 animate-pulse rounded bg-muted" />
          <div className="mt-1.5 h-4 w-3/4 animate-pulse rounded bg-muted" />
          <div className="mt-1.5 h-4 w-1/3 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-9 animate-pulse rounded-full bg-muted" />
        </li>
      ))}
    </ul>
  );
}

export default function Wishlist() {
  const navigate = useNavigate();
  const userId = useSelector((state) => state.user.userInfo?.id);
  const [entries, setEntries] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [busyId, setBusyId] = useState(null);

  // No wishlist yet (404) just means nothing has been saved.
  const fetchWishlist = useCallback(async () => {
    try {
      const response = await axiosInstance.get(`/users/wishlist/${userId}`);
      setEntries(response.data.wishlistItems ?? []);
      setStatus("ready");
    } catch (error) {
      if (error.response?.status === 404) {
        setEntries([]);
        setStatus("ready");
      } else {
        console.error("Error fetching wishlist:", error);
        setStatus("error");
      }
    }
  }, [userId]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  // The item leaves the page as soon as the server agrees.
  const runForItem = async (item, request, onDone) => {
    setBusyId(item.id);
    try {
      await request();
      setEntries((current) => current.filter((entry) => entry.product?._id !== item.id));
      notifyCountsChanged();
      onDone();
    } catch (error) {
      console.error("Wishlist update failed:", error);
      notify.error(error.response?.data?.message ?? "Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = (item) =>
    runForItem(
      item,
      () => axiosInstance.post("/users/wishlist/remove", { userId, id: item.id }),
      () => notify.success("Removed from your wishlist")
    );

  const moveToCart = (item, size) =>
    runForItem(
      item,
      () => axiosInstance.post("/users/movetocart", { userId, productId: item.id, size }),
      () =>
        notify.success("Moved to your cart", {
          item: { image: item.image, name: item.name, meta: `Size ${size} · ${formatPrice(item.price)}` },
          dismissLabel: "Continue shopping",
          action: { label: "View cart", onClick: () => navigate("/cart") },
        })
    );

  const items = entries.filter((entry) => entry.product).map(toItem);

  let content;
  if (status === "loading") {
    content = <WishlistSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your wishlist"
        actions={
          <Button
            variant="outline"
            className="h-10 rounded-full px-5"
            onClick={() => {
              setStatus("loading");
              fetchWishlist();
            }}
          >
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else if (items.length === 0) {
    content = (
      <EmptyState
        icon={Heart}
        title="Your wishlist is empty"
        actions={
          <Button asChild className="h-10 rounded-full px-5">
            <Link to="/shop">Shop shirts</Link>
          </Button>
        }
      >
        Tap the heart on any shirt to save it here for later.
      </EmptyState>
    );
  } else {
    content = (
      <ul className={gridClass}>
        {items.map((item, index) => (
          <WishlistCard
            key={item.id}
            item={item}
            busy={busyId === item.id}
            priority={index < 4}
            onRemove={removeItem}
            onMove={moveToCart}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="container mx-auto px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-5 flex items-baseline gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Wishlist</h1>
        {status === "ready" && items.length > 0 && (
          <span className="text-sm text-muted-foreground">{plural(items.length, "item")}</span>
        )}
      </div>
      {content}
    </div>
  );
}
