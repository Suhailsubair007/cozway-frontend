import {
  COLLAR_OPTIONS,
  COLOR_OPTIONS,
  FABRIC_OPTIONS,
  FIT_OPTIONS,
  PATTERN_OPTIONS,
  SLEEVE_OPTIONS,
} from "@/utils/productOptions";

// The shop's search, filters, sort and page live in the page URL, e.g.
// /shop?fits=Slim%20Fit&colors=Navy,White&sort=price_asc&page=2, so a refresh,
// the Back button or a shared link keeps them. Each filter `param` is also the
// query key the backend's advanced search reads.

// Filter groups after Category. `columns: 2` for the long lists.
export const OPTION_GROUPS = [
  {
    param: "fits",
    title: "Fit",
    options: FIT_OPTIONS.map(({ value, label }) => ({ value, label: `${label} fit` })),
  },
  { param: "sleeves", title: "Sleeve", options: SLEEVE_OPTIONS },
  { param: "colors", title: "Colour", options: COLOR_OPTIONS, columns: 2 },
  { param: "fabrics", title: "Fabric", options: FABRIC_OPTIONS, columns: 2 },
  { param: "patterns", title: "Pattern", options: PATTERN_OPTIONS },
  { param: "collars", title: "Collar", options: COLLAR_OPTIONS },
];

export const FILTER_PARAMS = ["categories", ...OPTION_GROUPS.map((group) => group.param)];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "a_z", label: "Name: A to Z" },
  { value: "z_a", label: "Name: Z to A" },
];

export const DEFAULT_SORT = "newest";

// 24 fills whole rows in the 2-, 3- and 4-column grids.
export const PAGE_SIZE = 24;

export const splitList = (value) => (value ? value.split(",").filter(Boolean) : []);

// The shop state in the URL's search params, with anything invalid replaced by
// its default (an unknown sort, page=0, page=abc).
export function readShopState(searchParams) {
  const sort = searchParams.get("sort");
  const page = Number.parseInt(searchParams.get("page") ?? "", 10);
  return {
    query: (searchParams.get("q") ?? "").trim(),
    selected: Object.fromEntries(
      FILTER_PARAMS.map((param) => [param, splitList(searchParams.get(param))])
    ),
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : DEFAULT_SORT,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// The /users/advanced-search query string for a shop state.
export function toApiQuery({ query, selected, sort, page }) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
    sortBy: sort,
  });
  if (query) params.set("searchTerm", query);
  for (const [param, values] of Object.entries(selected)) {
    if (values.length) params.set(param, values.join(","));
  }
  return params.toString();
}
