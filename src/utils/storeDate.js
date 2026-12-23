// The store runs in India. Offer and coupon end dates are calendar days in
// India: the backend keeps them valid until 23:59:59 IST on that day, so they
// are picked, compared and shown in India time whatever the browser's zone.
const STORE_TIME_ZONE = "Asia/Kolkata";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// "YYYY-MM-DD" (the value a date input uses) for the India calendar day of
// `value`, or "" if it isn't a date.
export const toStoreDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = Object.fromEntries(
    dayFormat.formatToParts(date).map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
};

// Today in India as "YYYY-MM-DD". Date input values compare as strings.
export const storeToday = () => toStoreDateInput(new Date());

const displayFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: STORE_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

// "31 Dec 2026": the last day an offer or coupon can be used. Same format as
// formatDate in utils/format.js, so every admin page shows dates one way.
export const formatStoreDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : displayFormat.format(date);
};
