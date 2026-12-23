/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { finalPrice, formatPrice } from "./productDisplay";

// One product card for the whole storefront: the home page rows and the shop.
// Give it a product from normalizeProduct (./productDisplay).

const LOW_STOCK = 5;

const imageClass =
  "absolute inset-0 h-full w-full object-cover transition duration-500 ease-out motion-safe:group-hover:scale-[1.04]";

export function ProductCard({ product, showCategory = false }) {
  const hasPrice = product.offerPrice !== undefined && product.offerPrice !== null;
  const final = hasPrice ? finalPrice(product) : 0;
  const discount =
    hasPrice && product.price > final
      ? Math.round(((product.price - final) / product.price) * 100)
      : 0;
  const stock = product.totalStock;
  const soldOut = stock === 0;
  const lowStock = typeof stock === "number" && stock > 0 && stock <= LOW_STOCK;

  return (
    <Link
      to={`/product/${product.id}`}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
        {product.image && (
          <img
            src={product.image}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn(
              imageClass,
              product.hoverImage && "group-hover:opacity-0",
              soldOut && "opacity-70"
            )}
          />
        )}
        {/* Second photo fades in on hover, the way shoppers expect on clothes. */}
        {product.hoverImage && (
          <img
            src={product.hoverImage}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn(imageClass, "opacity-0 group-hover:opacity-100")}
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

export function ProductCardSkeleton({ showCategory = false }) {
  return (
    <div aria-hidden="true">
      <div className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
      {showCategory && <div className="mt-2.5 h-3 w-1/4 animate-pulse rounded bg-muted" />}
      <div className={cn("h-4 w-3/4 animate-pulse rounded bg-muted", showCategory ? "mt-1.5" : "mt-2.5")} />
      <div className="mt-1.5 h-4 w-1/3 animate-pulse rounded bg-muted" />
    </div>
  );
}
