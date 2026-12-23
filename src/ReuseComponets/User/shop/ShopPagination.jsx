/* eslint-disable react/prop-types */
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Pages to show: the first and last, the current page and its neighbours, with
// a gap marker between runs ("1 … 4 5 6 … 12"). A gap of one page shows that
// page instead, since "…" would take the same room.
function pageItems(current, total) {
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const items = [];
  pages.forEach((page, index) => {
    const previous = pages[index - 1];
    if (previous !== undefined && page - previous === 2) items.push(page - 1);
    else if (previous !== undefined && page - previous > 2) items.push(`gap-${page}`);
    items.push(page);
  });
  return items;
}

const navButton = "h-10 rounded-full px-3 sm:px-4";

export function ShopPagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      <Button
        variant="outline"
        className={navButton}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4 sm:mr-1" aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </Button>

      <p className="px-3 text-sm text-muted-foreground sm:hidden">
        Page <span className="font-medium text-foreground">{page}</span> of {totalPages}
      </p>

      <ul className="hidden items-center gap-1 sm:flex">
        {pageItems(page, totalPages).map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <button
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={`Page ${item}`}
                className={cn(
                  "h-10 min-w-10 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  item === page
                    ? "bg-foreground text-background"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground"
                )}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} aria-hidden="true" className="w-6 text-center text-muted-foreground">
              …
            </li>
          )
        )}
      </ul>

      <Button
        variant="outline"
        className={navButton}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4 sm:ml-1" aria-hidden="true" />
      </Button>
    </nav>
  );
}
