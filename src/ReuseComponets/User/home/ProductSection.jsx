import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { formatCurrency } from "@/utils/format";

// Price after the product's offer: offerPrice is the selling price and the
// offer takes a % off it (same rule as the product page and cart).
const finalPrice = (product) => {
  const base = Number(product.offerPrice) || 0;
  const percent = Number(product.offer?.offer_value) || 0;
  return percent ? base - (base * percent) / 100 : base;
};

// "₹1,299" for whole rupees, "₹1,869.15" otherwise.
const formatPrice = (value) =>
  formatCurrency(value, {
    decimals: Number.isInteger(Math.round(value * 100) / 100) ? 0 : 2,
  });

// /users/latest sends full products; /users/casual and /formal send a short form.
const normalize = (product) => ({
  id: product._id ?? product.id,
  name: product.name,
  image: product.image ?? product.images?.[0],
  price: Number(product.price) || 0,
  offerPrice: product.offerPrice,
  offer: product.offer,
  totalStock: product.totalStock,
});

function ProductCard({ product }) {
  const hasPrice = product.offerPrice !== undefined;
  const final = hasPrice ? finalPrice(product) : 0;
  const discount =
    hasPrice && product.price > final
      ? Math.round(((product.price - final) / product.price) * 100)
      : 0;
  const soldOut = product.totalStock === 0;

  return (
    <Link
      to={`/product/${product.id}`}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted">
        {product.image && (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        )}
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-full bg-neutral-900/90 px-2.5 py-1 text-[11px] font-medium text-white">
            Sold out
          </span>
        )}
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <h3 className="line-clamp-1 text-sm font-medium text-foreground sm:text-[15px]">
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

function CardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="aspect-[2/3] animate-pulse rounded-xl bg-muted" />
      <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-muted" />
    </div>
  );
}

// A home page row: heading, "View all" link and up to `limit` product cards.
// Hidden when the endpoint has no products or fails, so the page never shows
// an empty section.
export default function ProductSection({
  id,
  title,
  subtitle,
  endpoint,
  limit = 4,
  className = "",
}) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    axiosInstance
      .get(endpoint)
      .then((response) => {
        if (cancelled) return;
        const list = Array.isArray(response.data) ? response.data : [];
        setProducts(list.slice(0, limit).map(normalize));
        setStatus("ready");
      })
      .catch((error) => {
        console.error(`Error fetching ${endpoint}:`, error);
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [endpoint, limit]);

  if (status !== "loading" && products.length === 0) return null;

  return (
    <section aria-labelledby={id} className={`py-12 sm:py-16 ${className}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <h2
              id={id}
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                {subtitle}
              </p>
            )}
          </div>
          <Link
            to="/shop"
            className="group inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            View all
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {status === "loading"
            ? Array.from({ length: limit }, (_, i) => <CardSkeleton key={i} />)
            : products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </div>
      </div>
    </section>
  );
}
