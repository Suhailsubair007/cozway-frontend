/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/ReuseComponets/User/shop/ProductCard";
import { normalizeProduct } from "@/ReuseComponets/User/shop/productDisplay";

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

  // Leaving the page cancels the request instead of letting it finish unused.
  useEffect(() => {
    const controller = new AbortController();
    axiosInstance
      .get(endpoint, { signal: controller.signal })
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        setProducts(list.slice(0, limit).map(normalizeProduct));
        setStatus("ready");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(`Error fetching ${endpoint}:`, error);
        setStatus("error");
      });
    return () => controller.abort();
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
            ? Array.from({ length: limit }, (_, i) => <ProductCardSkeleton key={i} />)
            : products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </div>
      </div>
    </section>
  );
}
