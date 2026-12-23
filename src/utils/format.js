// Shared display formats for the admin panel, so money, numbers and dates look
// the same on every page. The store runs in India: amounts are rupees with
// Indian digit grouping, and dates are India calendar days.
const STORE_TIME_ZONE = "Asia/Kolkata";

const currencyFormats = {
  0: new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }),
  2: new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
};

const numberFormat = new Intl.NumberFormat("en-IN");

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: STORE_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: STORE_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

// "₹1,23,456.00"; pass { decimals: 0 } for "₹1,23,456" (chart axes, tiles).
export const formatCurrency = (value, { decimals = 2 } = {}) =>
  (currencyFormats[decimals] ?? currencyFormats[2]).format(toNumber(value));

// "1,23,456"
export const formatNumber = (value) => numberFormat.format(toNumber(value));

const toDate = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// "23 Dec 2026", or "—" when there is no valid date.
export const formatDate = (value) => {
  const date = toDate(value);
  return date ? dateFormat.format(date) : "—";
};

// "23 Dec 2026, 4:05 pm", or "—" when there is no valid date.
export const formatDateTime = (value) => {
  const date = toDate(value);
  return date ? dateTimeFormat.format(date) : "—";
};

// "pending" / "PENDING" -> "Pending"; "cash on delivery" -> "Cash on delivery".
export const formatLabel = (value) => {
  if (!value) return "—";
  const text = String(value).replace(/[_-]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};
