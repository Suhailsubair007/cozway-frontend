/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, ChevronDown, PackageSearch, SlidersHorizontal, X } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { optionLabel } from "@/utils/productOptions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterPanel, OptionList } from "./FilterPanel";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { normalizeProduct } from "./productDisplay";
import { ShopPagination } from "./ShopPagination";
import {
  DEFAULT_SORT,
  FILTER_PARAMS,
  OPTION_GROUPS,
  SORT_OPTIONS,
  readShopState,
  toApiQuery,
} from "./filters";

// The shop: one slim bar of filter menus and sort above a 4-across grid.
// Search lives in the site header (HeaderSearch), which sets ?q= here.

const EMPTY_RESULT = { products: [], totalPages: 0, totalProducts: 0 };
const SKELETON_COUNT = 8;
// Height of the sticky site header, so scrolling to the results clears it.
const HEADER_OFFSET = 80;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

function ProductGrid({ children, className, ...props }) {
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8",
        className
      )}
      {...props}
    >
      {children}
    </ul>
  );
}

function StateMessage({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-neutral-50 px-6 py-14 text-center">
      <Icon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <h2 className="mt-3 text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</p>
      {action}
    </div>
  );
}

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold leading-none text-background">
      {count}
      <span className="sr-only"> selected</span>
    </span>
  );
}

// One filter group on wide screens: a pill that opens a short checkbox list.
// Ticks apply straight away, like the rest of the shop.
function FilterMenu({ title, count, onClear, wide = false, children }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "group inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3 text-sm text-foreground transition-colors hover:border-foreground/40 data-[state=open]:border-foreground",
            count > 0 && "border-foreground font-medium",
            focusRing
          )}
        >
          {title}
          <CountBadge count={count} />
          <ChevronDown
            className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className={cn("rounded-xl p-0", wide ? "w-72" : "w-56")}
      >
        <div className="max-h-72 overflow-y-auto overscroll-contain px-3 py-2">{children}</div>
        {count > 0 && (
          <div className="flex justify-end border-t px-3 py-2">
            <button
              type="button"
              onClick={onClear}
              className={cn(
                "rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline",
                focusRing
              )}
            >
              Clear
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default function ShopCatalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Parsed once per URL change, not on every render.
  const urlState = searchParams.toString();
  const shop = useMemo(() => readShopState(new URLSearchParams(urlState)), [urlState]);
  const apiQuery = useMemo(() => toApiQuery(shop), [shop]);

  const [result, setResult] = useState(EMPTY_RESULT);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [reloadKey, setReloadKey] = useState(0);
  const [categories, setCategories] = useState([]);
  const [categoriesStatus, setCategoriesStatus] = useState("loading");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef(null);

  // Writes changes to the URL ("" or [] removes a key). Anything but a page
  // change goes back to page 1. Filters and sort replace the history entry,
  // so Back leaves the shop instead of undoing ticks one by one.
  const updateParams = useCallback(
    (changes, { replace = true } = {}) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            const text = Array.isArray(value) ? value.join(",") : String(value ?? "");
            if (text) next.set(key, text);
            else next.delete(key);
          }
          if (!("page" in changes)) next.delete("page");
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    let cancelled = false;
    axiosInstance
      .get("/users/get_active_categories")
      .then((response) => {
        if (cancelled) return;
        setCategories(Array.isArray(response.data) ? response.data : []);
        setCategoriesStatus("ready");
      })
      .catch((error) => {
        console.error("Error fetching categories:", error);
        if (!cancelled) setCategoriesStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // One request per URL state; a newer one cancels the older, so a slow reply
  // can never replace newer results.
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    axiosInstance
      .get(`/users/advanced-search?${apiQuery}`, { signal: controller.signal })
      .then((response) => {
        const data = response.data ?? {};
        setResult({
          products: (Array.isArray(data.products) ? data.products : []).map(normalizeProduct),
          totalPages: Number(data.totalPages) || 0,
          totalProducts: Number(data.totalProducts) || 0,
        });
        setStatus("ready");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Error fetching products:", error);
        setResult(EMPTY_RESULT);
        setStatus("error");
      });
    return () => controller.abort();
  }, [apiQuery, reloadKey]);

  // A page past the end (an old link, or fewer results now) goes to the last page.
  useEffect(() => {
    if (status === "ready" && result.totalPages > 0 && shop.page > result.totalPages) {
      updateParams({ page: result.totalPages === 1 ? "" : result.totalPages });
    }
  }, [status, result.totalPages, shop.page, updateParams]);

  const activeFilterCount = FILTER_PARAMS.reduce(
    (count, param) => count + shop.selected[param].length,
    0
  );
  const hasActive = activeFilterCount > 0 || Boolean(shop.query);

  const toggleFilter = (param, value) => {
    const current = shop.selected[param];
    updateParams({
      [param]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    });
  };

  const clearAll = () =>
    updateParams({
      q: "",
      ...Object.fromEntries(FILTER_PARAMS.map((param) => [param, ""])),
    });

  const changeSort = (value) => updateParams({ sort: value === DEFAULT_SORT ? "" : value });

  // Page changes add a history entry, so Back returns to the previous page.
  const goToPage = (page) => {
    updateParams({ page: page === 1 ? "" : page }, { replace: false });
    const top = resultsRef.current
      ? resultsRef.current.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET
      : 0;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion ? "auto" : "smooth" });
  };

  const categoryOptions = categories.map((category) => ({
    value: category._id,
    label: category.name,
  }));

  const chips = [
    ...(shop.query
      ? [{ key: "q", label: `“${shop.query}”`, onRemove: () => updateParams({ q: "" }) }]
      : []),
    ...shop.selected.categories.map((id) => ({
      key: `categories-${id}`,
      label: categories.find((category) => category._id === id)?.name ?? "Category",
      onRemove: () => toggleFilter("categories", id),
    })),
    ...OPTION_GROUPS.flatMap((group) =>
      shop.selected[group.param].map((value) => ({
        key: `${group.param}-${value}`,
        label: optionLabel(group.options, value),
        onRemove: () => toggleFilter(group.param, value),
      }))
    ),
  ];

  const loading = status === "loading";
  // While new results load, the old count stays, so the bar doesn't jump.
  const countText =
    status === "error" || (loading && result.products.length === 0)
      ? ""
      : plural(result.totalProducts, "shirt");
  const sortLabel = SORT_OPTIONS.find((option) => option.value === shop.sort)?.label;

  const categoryMenuBody =
    categoriesStatus === "loading" ? (
      <p className="py-1.5 text-sm text-muted-foreground">Loading…</p>
    ) : categoriesStatus === "error" ? (
      <p className="py-1.5 text-sm text-muted-foreground">Couldn&apos;t load the categories.</p>
    ) : (
      <OptionList
        idPrefix="menu"
        param="categories"
        options={categoryOptions}
        selected={shop.selected.categories}
        onToggle={toggleFilter}
      />
    );

  let results;
  if (status === "error") {
    results = (
      <StateMessage
        icon={AlertCircle}
        title="We couldn't load the shirts"
        action={
          <Button
            variant="outline"
            className="mt-5 h-10 rounded-full px-5"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </StateMessage>
    );
  } else if (loading && result.products.length === 0) {
    results = (
      <ProductGrid aria-hidden="true">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <li key={i}>
            <ProductCardSkeleton showCategory />
          </li>
        ))}
      </ProductGrid>
    );
  } else if (result.products.length === 0) {
    results = (
      <StateMessage
        icon={PackageSearch}
        title={
          shop.query
            ? `No shirts match “${shop.query}”`
            : hasActive
              ? "No shirts match these filters"
              : "No shirts in the shop yet"
        }
        action={
          hasActive && (
            <Button variant="outline" className="mt-5 h-10 rounded-full px-5" onClick={clearAll}>
              Clear all filters
            </Button>
          )
        }
      >
        {hasActive
          ? "Try removing a filter or searching for something else."
          : "New shirts are on the way. Check back soon."}
      </StateMessage>
    );
  } else {
    results = (
      <>
        <ProductGrid
          aria-busy={loading}
          className={cn("transition-opacity duration-200", loading && "opacity-60")}
        >
          {/* A CSS fade-in per new card (no JS animation per card); the first
              row's photos load straight away. */}
          {result.products.map((product, index) => (
            <li
              key={product.id}
              className="duration-300 animate-in fade-in slide-in-from-bottom-2 fill-mode-both motion-reduce:animate-none"
              style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
            >
              <ProductCard product={product} showCategory priority={index < 4} />
            </li>
          ))}
        </ProductGrid>
        <ShopPagination
          page={Math.min(shop.page, Math.max(result.totalPages, 1))}
          totalPages={result.totalPages}
          onPageChange={goToPage}
        />
      </>
    );
  }

  return (
    <div className="container mx-auto px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pt-6">
      <h1 className="sr-only">Shop all shirts</h1>

      {/* Filter bar: menus on wide screens, one Filters button on small ones. */}
      <div className="flex items-center gap-2">
        <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
          {(categoriesStatus !== "ready" || categories.length > 0) && (
            <FilterMenu
              title="Category"
              count={shop.selected.categories.length}
              onClear={() => updateParams({ categories: "" })}
            >
              {categoryMenuBody}
            </FilterMenu>
          )}
          {OPTION_GROUPS.map((group) => (
            <FilterMenu
              key={group.param}
              title={group.title}
              count={shop.selected[group.param].length}
              onClear={() => updateParams({ [group.param]: "" })}
              wide={group.columns === 2}
            >
              <OptionList
                idPrefix="menu"
                param={group.param}
                options={group.options}
                columns={group.columns}
                selected={shop.selected[group.param]}
                onToggle={toggleFilter}
              />
            </FilterMenu>
          ))}
        </div>

        <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-9 gap-2 rounded-full px-3.5 lg:hidden">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
              <CountBadge count={activeFilterCount} />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-full max-w-sm flex-col gap-0 p-0 sm:max-w-sm">
            <SheetHeader className="border-b px-5 py-4 text-left">
              <SheetTitle className="text-base">Filters</SheetTitle>
              <SheetDescription className="sr-only">
                Narrow down the shirts. Changes apply straight away.
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5">
              <FilterPanel
                idPrefix="sheet"
                selected={shop.selected}
                onToggle={toggleFilter}
                categories={categories}
                categoriesStatus={categoriesStatus}
              />
            </div>
            <div className="flex gap-3 border-t px-5 py-4">
              <Button
                variant="outline"
                className="h-11 flex-1 rounded-full"
                onClick={clearAll}
                disabled={!hasActive}
              >
                Clear all
              </Button>
              <Button className="h-11 flex-1 rounded-full" onClick={() => setFiltersOpen(false)}>
                {status === "ready"
                  ? `Show ${plural(result.totalProducts, "shirt")}`
                  : "Show results"}
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          {/* On phones the count is in the Filters sheet's button instead. */}
          <p
            aria-live="polite"
            className="sr-only whitespace-nowrap text-sm text-muted-foreground sm:not-sr-only"
          >
            {countText}
          </p>
          <Select value={shop.sort} onValueChange={changeSort}>
            <SelectTrigger
              aria-label={`Sort by: ${sortLabel}`}
              className={cn("h-9 w-auto gap-2 rounded-full bg-white px-3.5 text-sm", focusRing)}
            >
              {/* Nested: the trigger's [&>span]:line-clamp-1 would override "hidden". */}
              <span>
                <span className="mr-1 hidden text-muted-foreground sm:inline">Sort:</span>
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent align="end">
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {chips.length > 0 && (
        <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label}`}
                className={cn(
                  "inline-flex h-7 max-w-[16rem] items-center gap-1 rounded-full bg-neutral-100 pl-3 pr-2 text-xs font-medium text-foreground transition-colors hover:bg-neutral-200",
                  focusRing
                )}
              >
                <span className="truncate">{chip.label}</span>
                <X className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={clearAll}
              className={cn(
                "ml-1 rounded text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground",
                focusRing
              )}
            >
              Clear all
            </button>
          </li>
        </ul>
      )}

      <section ref={resultsRef} aria-label="Shirts" className="mt-5">
        {results}
      </section>
    </div>
  );
}
