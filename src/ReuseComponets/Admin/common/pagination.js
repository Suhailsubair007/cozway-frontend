import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

// Current page number kept in the URL (?page=3), so refresh, Back and shared
// links keep the admin's place. Returns [page, setPage].
export function usePageParam(key = "page") {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(parseInt(searchParams.get(key), 10) || 1, 1);

  const setPage = useCallback(
    (next) => {
      setSearchParams(
        (params) => {
          const updated = new URLSearchParams(params);
          if (next <= 1) updated.delete(key);
          else updated.set(key, String(next));
          return updated;
        },
        { replace: false }
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [key, setSearchParams]
  );

  return [page, setPage];
}

// Slice of `items` for client-side paging of lists the API returns whole.
export function paginate(items, page, pageSize) {
  const totalPages = Math.max(Math.ceil(items.length / pageSize), 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    pageItems: items.slice(start, start + pageSize),
    totalPages,
    page: safePage,
  };
}
