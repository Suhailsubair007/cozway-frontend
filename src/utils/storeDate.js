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

// "31/12/2026": the last day an offer or coupon can be used.
export const formatStoreDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { timeZone: STORE_TIME_ZONE })
    : "";
