/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import axiosInstance from "@/config/axiosConfig";
import { ProductCard, ProductCardSkeleton } from "./shop/ProductCard";
import { normalizeProduct } from "./shop/productDisplay";

const MAX_ITEMS = 8;
const gridClass = "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-4 lg:gap-x-5";

// "You may also like": other shirts in the same category. The product page
// mounts it once per product, so it fetches once per product.
//
// /users/related doesn't send the products' offers, so the cards leave the
// price out rather than show one without the offer.
export default function RelatedProducts({ categoryId, excludeId }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready

  useEffect(() => {
    if (!categoryId) return undefined;
    const controller = new AbortController();
    axiosInstance
      .get(`/users/related/${categoryId}`, { signal: controller.signal })
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        setProducts(
          list
            .filter((product) => product._id !== excludeId)
            .slice(0, MAX_ITEMS)
            .map((product) => ({ ...normalizeProduct(product), offerPrice: undefined }))
        );
        setStatus("ready");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        // 404 means the category has no other shirts.
        if (error.response?.status !== 404) {
          console.error("Failed to fetch related products:", error);
        }
        setProducts([]);
        setStatus("ready");
      });
    return () => controller.abort();
  }, [categoryId, excludeId]);

  if (!categoryId || (status === "ready" && products.length === 0)) return null;

  return (
    <section aria-labelledby="related-heading" className="border-t bg-white">
      <div className="container mx-auto px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <h2 id="related-heading" className="mb-6 text-xl font-semibold tracking-tight">
          You may also like
        </h2>
        <ul className={gridClass} aria-busy={status === "loading"}>
          {status === "loading"
            ? [0, 1, 2, 3].map((i) => (
                <li key={i} aria-hidden="true">
                  <ProductCardSkeleton showCategory showPrice={false} />
                </li>
              ))
            : products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} showCategory />
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}
