/* eslint-disable react/prop-types */
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/utils/format";
import { cn } from "@/lib/utils";

// Page numbers to show: always the first and last, the current page and its
// neighbours, with "…" for the gaps. e.g. 1 … 4 5 6 … 20
function pageWindow(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) result.push(`gap-${p}`);
    result.push(p);
  });
  return result;
}

// One pagination control for every admin list. Real buttons (keyboard and
// screen-reader friendly), disabled at the ends, with a "Showing x–y of z"
// summary when the total is known. Renders only the summary for one page.
export default function AdminPagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  itemLabel = "results",
  className,
}) {
  const pages = Math.max(totalPages || 1, 1);
  const hasTotal = typeof totalItems === "number" && typeof pageSize === "number";

  if (hasTotal && totalItems === 0) return null;
  if (!hasTotal && pages <= 1) return null;

  const first = hasTotal ? (page - 1) * pageSize + 1 : null;
  const last = hasTotal ? Math.min(page * pageSize, totalItems) : null;

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-col items-center gap-3 sm:flex-row sm:justify-between",
        className
      )}
    >
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {hasTotal
          ? `Showing ${formatNumber(first)}–${formatNumber(last)} of ${formatNumber(totalItems)} ${itemLabel}`
          : `Page ${page} of ${pages}`}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="ml-1 hidden sm:inline">Previous</span>
          </Button>
          {pageWindow(page, pages).map((item) =>
            typeof item === "string" ? (
              <span key={item} className="px-2 text-sm text-muted-foreground" aria-hidden="true">
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? "default" : "ghost"}
                size="sm"
                className="min-w-9"
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
              >
                {item}
              </Button>
            )
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pages}
            aria-label="Next page"
          >
            <span className="mr-1 hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </nav>
  );
}
