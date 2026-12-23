/* eslint-disable react/prop-types */
import { useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { finalPrice, formatPrice } from "./productDisplay";

// One product card for the whole storefront: the home page rows, the shop and
// "You may also like". Give it a product from normalizeProduct (./productDisplay).
// `priority` is for cards in the first visible row: their photo loads at once
// instead of lazily.

const LOW_STOCK = 5;

const imageClass =
  "absolute inset-0 h-full w-full object-cover transition duration-500 ease-out motion-safe:group-hover:scale-[1.04]";

export function ProductCard({ product, showCategory = false, priority = false }) {
  // The second photo is fetched on the first hover, not with every card, and
  // the first photo only fades out once it has loaded (no blank flash).
  const [wantsHoverImage, setWantsHoverImage] = useState(false);
  const [hoverImageReady, setHoverImageReady] = useState(false);

  const hasPrice = product.offerPrice !== undefined && product.offerPrice !== null;
  const final = hasPrice ? finalPrice(product) : 0;
  const discount =
    hasPrice && product.price > final
      ? Math.round(((product.price - final) / product.price) * 100)
      : 0;
  const stock = product.totalStock;
  const soldOut = stock === 0;
  const lowStock = typeof stock === "number" && stock > 0 && stock <= LOW_STOCK;
  const loadHoverImage = () => {
    if (product.hoverImage && !wantsHoverImage) setWantsHoverImage(true);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      onMouseEnter={loadHoverImage}
      onFocus={loadHoverImage}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
        {product.image && (
          <img
            src={product.image}
            alt=""
            loading={priority ? "eager" : "lazy"}
            // React 18 only passes the lowercase spelling through to the <img>.
            // eslint-disable-next-line react/no-unknown-property
            fetchpriority={priority ? "high" : undefined}
            decoding="async"
            className={cn(
              imageClass,
              hoverImageReady && "group-hover:opacity-0",
              soldOut && "opacity-70"
            )}
          />
        )}
        {wantsHoverImage && (
          <img
            src={product.hoverImage}
            alt=""
            decoding="async"
            onLoad={() => setHoverImageReady(true)}
            className={cn(imageClass, "opacity-0", hoverImageReady && "group-hover:opacity-100")}
          />
        )}
        {(soldOut || lowStock) && (
          <span
            className={cn(
              "absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-medium",
              soldOut
                ? "bg-neutral-900/90 text-white"
                : "bg-white/95 text-warning shadow-sm"
            )}
          >
            {soldOut ? "Sold out" : `Only ${stock} left`}
          </span>
        )}
      </div>
      <div className="mt-2.5 space-y-0.5 px-0.5">
        {showCategory && (
          // Kept even when empty so every card in a row is the same height.
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {product.category || "\u00a0"}
          </p>
        )}
        <h3 className="line-clamp-1 text-sm font-medium text-foreground transition-colors group-hover:text-foreground/80">
          {product.name}
        </h3>
        {hasPrice && (
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-semibold text-foreground">
              {formatPrice(final)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-xs text-muted-foreground line-through">
                  <span className="sr-only">Was </span>
                  {formatPrice(product.price)}
                </span>
                <span className="text-xs font-medium text-success">
                  {discount}% off
                </span>
              </>
            )}
          </p>
        )}
      </div>
    </Link>
  );
}

// Each bar sits in a box the height of the text line it stands for (xs = 16px,
// sm = 20px), so the card doesn't move when the real text arrives.
function SkeletonLine({ lineClass, barClass }) {
  return (
    <div className={cn("flex items-center", lineClass)}>
      <div className={cn("animate-pulse rounded bg-muted", barClass)} />
    </div>
  );
}

export function ProductCardSkeleton({ showCategory = false, showPrice = true }) {
  return (
    <div aria-hidden="true">
      <div className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
      <div className="mt-2.5 space-y-0.5 px-0.5">
        {showCategory && <SkeletonLine lineClass="h-4" barClass="h-3 w-1/4" />}
        <SkeletonLine lineClass="h-5" barClass="h-3.5 w-3/4" />
        {showPrice && <SkeletonLine lineClass="h-5" barClass="h-3.5 w-1/3" />}
      </div>
    </div>
  );
}
