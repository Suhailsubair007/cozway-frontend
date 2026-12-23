// Tells the header to fetch the cart and wishlist counts again after a page
// changes either one, so its badges match what the page shows.
export const COUNTS_CHANGED = "cozway:counts-changed";

export const notifyCountsChanged = () => window.dispatchEvent(new Event(COUNTS_CHANGED));
