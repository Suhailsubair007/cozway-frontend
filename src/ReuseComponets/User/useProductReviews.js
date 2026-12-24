import { useCallback, useEffect, useState } from "react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";

// Loads a product's reviews: the summary, the first page, the customer's
// own review and whether they may write one. Used by the product page for
// the rating under the name and by the reviews section.
export function useProductReviews(productId) {
  const [data, setData] = useState({
    status: "loading", // loading | ready | error
    summary: null,
    reviews: [],
    page: 1,
    hasMore: false,
    myReview: null,
    canReview: false,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // A reload after a change keeps the current reviews on screen until the
  // new ones arrive.
  useEffect(() => {
    const controller = new AbortController();
    axiosInstance
      .get(`/users/reviews/${productId}`, { signal: controller.signal })
      .then(({ data: body }) => setData({ status: "ready", ...body }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch reviews:", error);
        setData((current) => ({ ...current, status: "error" }));
      });
    return () => controller.abort();
  }, [productId, reloadKey]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const { data: body } = await axiosInstance.get(`/users/reviews/${productId}`, {
        params: { page: data.page + 1 },
      });
      setData((current) => ({
        ...current,
        summary: body.summary,
        reviews: [
          ...current.reviews,
          ...body.reviews.filter((review) => !current.reviews.some((r) => r._id === review._id)),
        ],
        page: body.page,
        hasMore: body.hasMore,
      }));
    } catch (error) {
      console.error("Failed to fetch more reviews:", error);
      notify.error("Couldn't load more reviews. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  };

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  return { ...data, loadingMore, loadMore, reload };
}
